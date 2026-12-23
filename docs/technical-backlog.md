# Technical Backlog

Living reference of the architecture audit done on 2026-12-08 (repository at `main`, commit `3af1456`). It records the current state, the known gaps and the standards every new module must follow.

**Strategy:** gaps are not fixed in a dedicated hardening phase. Each one is addressed incrementally, when a feature intersects it. Deploy and CI/CD items are closed before the first Render deploy. When a gap is resolved, check it off and link the commit or ADR.

Items marked *(verify)* were inferred from reading the code and have not been reproduced. The test suite and RuboCop were not executed during the audit (local Ruby 3.3.0 versus the pinned 4.0.9).

## 1. Current architecture

**Overview**

- Rails 8.1 in API mode serves the Vite build from `public/` on the same origin, so there is no CORS. Production is a single multi-stage Docker image (ADR-0009, ADR-0013).
- The React app talks to `/api/v1` through `apiRequest` (`frontend/src/api/client.ts`), with `credentials: 'include'` and `Accept-Language: navigator.language`. Callers branch on the error `code`, never on its text.

**Routes** (`backend/config/routes.rb`)

- `/up` is the native Rails health check.
- Under `/api/v1`: `GET health`, `POST users`, `POST/DELETE session`, `GET me`.
- A `GET *path` catch-all returns `index.html` (`SpaController`) except for `/api` paths.

**Authentication**

- Session cookie `_core_hub_session`: `HttpOnly`, `SameSite=Lax`, `secure` in production. The middleware is added manually in `config/application.rb` because `api_only` omits it.
- `ApplicationController` runs `before_action :require_login`. Public endpoints use an explicit `skip_before_action` (health, signup, session, spa).
- `Authenticatable` provides `current_user`, `login` (with `reset_session`) and `logout`.
- Login is rate limited to 10 attempts per 3 minutes per IP (`rate_limit`, `memory_store` counters).
- `User` uses `has_secure_password`, normalizes the email (`strip.downcase`), requires a unique, well-formed email and a password of at least 8 characters.

**Error contract**

- `ApiErrors` renders RFC 9457 `application/problem+json` with `type`, `title`, `status`, `detail`, `code` and `errors`.
- `errors` comes from `errors.to_hash`, without attribute prefix.
- Only `RecordInvalid` and `ParameterMissing` are rescued. `require_login` and `rate_limit` call `render_problem` directly.

**i18n**

- Locales are `en` (default) and `pt-BR`, selected from `Accept-Language` by primary subtag. Rescue handlers rebuild messages inside `with_locale(requested_locale)` because the `around_action` has already finished.

**Infrastructure**

- Production `Dockerfile`, `backend/Dockerfile.dev`, `docker-compose.yml` (db, backend, frontend).
- ADR-0001 to ADR-0015, empty `CHANGELOG.md`, `.tool-versions` (Ruby 4.0.9, Node 24.22.1).

## 2. Database standard today

`db/schema.rb` has one table, `users`, and one migration.

| Item | Current state |
| --- | --- |
| Primary key | `bigint` auto-increment (Rails default). No `config.generators` override. Only the `plpgsql` extension is enabled. |
| Foreign keys | None yet. |
| `null: false` | Only `created_at` and `updated_at`. `email` and `password_digest` are nullable in the database; only the model guards them. |
| Indexes | Unique `index_users_on_email`, case-sensitive. Uniqueness depends on the model downcasing. |
| Constraints | No `CHECK` constraints. |
| Numeric precision | No numeric columns yet, so there is no money convention. |
| Timestamps | `datetime`, default precision (6). |
| Time zone | Not configured (UTC). |

## 3. Gaps

### High priority (before growing the domain or deploying)

1. **No ownership or per-user scoping.** Two users exist (owner and partner, ADR-0003) and there is no ownership model. Every domain table needs `user_id` (or a household concept), and reads must go through `current_user.<association>` to avoid IDOR with sequential IDs. *Closes with: Finance module.*
2. **No CI, Lefthook, commitlint, release-please or `render.yaml`.** There is no `.github/`. CLAUDE.md and ADR-0006 describe Lefthook and commitlint as active, but they are not in the repository. The RuboCop rule-set ADR promised by ADR-0006 does not exist. *Closes with: pre-deploy.*
3. **Migrations do not run on deploy.** The Dockerfile `CMD` only starts the server. Add a Render `preDeployCommand` (or an entrypoint) running `db:migrate`. *Closes with: pre-deploy.*
4. **`pt-BR` locale covers only a handful of keys.** New validations (`too_long`, `not_a_number`, `inclusion`, `greater_than`, `taken` on other models) fall back to English in production and show "translation missing" in development and test. ADR-0015 requires a locale key parity test, which does not exist. Fix with `rails-i18n` and/or `i18n-tasks`. *Closes with: Finance endpoints.*
5. **Error contract gaps.**
   - `RecordNotFound`, `RecordNotUnique` (signup race), malformed JSON and unknown `/api` routes return a 404 or 500 outside problem+json. The code comment says "Every error response" uses the contract.
   - `bad_request` forwards `exception.message` untranslated, and `params.permit` never raises `ParameterMissing`, so the handler is currently dead code.
   *Closes with: Finance endpoints (`RecordNotFound` first).*
6. **One-year cache on `index.html` *(verify)*.** `public_file_server.headers` in `production.rb` applies `max-age=1.year` to every file in `public/`. `ActionDispatch::Static` serves `public/index.html` for `/` with that header before the SPA route is reached, so browsers may keep stale HTML after a deploy. The SPA spec does not cover `/`. *Closes with: pre-deploy.*
7. **No Content Security Policy.** Rails serves the frontend HTML but there is no `content_security_policy.rb`. `default-src 'self'` would enforce the no-third-party-scripts principle. The theme script inlined in `index.html` needs a hash or nonce. *Closes with: pre-deploy.*

### Security and validation

8. Open signup has no rate limit and reveals registered emails through the "already taken" message. It is also expensive (bcrypt). ADR-0014 accepts open signup but not this cost.
9. Login leaks email existence by timing: no bcrypt comparison runs when the email is unknown.
10. Client IP behind Render's proxy *(verify)*: if `remote_ip` does not resolve `X-Forwarded-For` correctly, the rate limit may group all users under one IP or be bypassed with a forged header. Counters also reset on every deploy (ADR-0014).
11. Non-string `email` or `password` on login *(verify)*: `find_by(email: params[:email])` and `authenticate(params[:password])` get the raw value, so a hash or array may cause a 500. No spec covers it.
12. Sessions have no expiry or revocation. The cookie lasts for the browser session and logout only clears it, so a stolen cookie stays valid until `secret_key_base` rotates. Specs never assert the cookie attributes.
13. CSRF relies only on `SameSite=Lax`. That holds while no GET has side effects. Consider checking `Origin` / `Sec-Fetch-Site` on write methods.
14. `config.hosts` is commented out in production (no Host header protection). *Closes with: pre-deploy.*
15. The production `database.yml` uses `username: backend` and `BACKEND_DATABASE_PASSWORD`. It works if Render injects `DATABASE_URL`, but it is confusing and should be aligned.
16. `brakeman` is not in the Gemfile, and `bundler-audit` is installed but not wired to any workflow.
17. Minor contract details: `Accept-Language` ignores `q` values; there is no `Content-Language` or `Vary: Accept-Language`; with `type: about:blank`, RFC 9457 recommends the HTTP status phrase as `title`.

### ADR versus code inconsistencies

- ADR-0014 says test uses `null_store` and development uses `memory_store`. Test already uses `memory_store`, and so does development.
- ADR-0003 mentions a server-side session identifier, but the whole session lives in the encrypted cookie.
- ADR-0013 says `/up` is excluded from the SPA fallback. It works only because the route is declared earlier. `/up` and `/api/v1/health` coexist and neither checks the database.
- ADR-0002 requires verifying Render Postgres backup and retention before go-live, and nothing records it.

### Tests

Existing: `user_spec`, `authentication_spec` (signup, login, logout, `/me`, rate limit, i18n), `health_spec`, `spa_spec`.

Missing:

- Session whose user was deleted.
- `reset_session` on login.
- Malformed parameters.
- 404 as problem+json.
- Locale key parity.
- Cache header on `/`.
- Cookie attributes.
- Code coverage (no `simplecov`).
- Production behavior (for example `force_ssl`).

### Required by ADRs but not yet present

- Data export in an open format (ADR-0007): no convention or concern yet.
- Password change, email change and account deletion. Password reset was deferred on purpose (ADR-0003).
- Production variables are undocumented (`RAILS_MASTER_KEY`, `DATABASE_URL`, `FORCE_SSL`, `RAILS_LOG_LEVEL`); `.env.example` only has `POSTGRES_PASSWORD`.

## 4. Readiness checklist: mandatory standards for new modules

**Database**

- [ ] Keep `bigint` auto-increment primary keys (`config.generators` made explicit when the first domain table is created).
- [ ] Every domain table has `user_id` with `null: false`, `foreign_key: true` and an index. Uniqueness constraints are composite and scoped by user.
- [ ] Required columns are `null: false` in the database, not only validated. Use `CHECK` constraints for domain rules.
- [ ] Money and business-date conventions are fixed in the Finance module and then reused.

**Controllers**

- [ ] Every controller inherits from `ApplicationController`. A public endpoint is an explicit exception with `skip_before_action :require_login` and a reason.
- [ ] All data access goes through `current_user.<association>`, never `Model.find(params[:id])`.
- [ ] Controllers other than authentication never touch `session`.
- [ ] Filtering and sorting that grows beyond a single `where` (more than one criterion, or reused by another endpoint) lives in a query object in `app/queries/`, not in the controller. Simple one-criterion filters, like `categories?kind=`, may stay inline.
- [ ] Every resource offers a JSON or CSV export (ADR-0007).

**Errors and i18n**

- [ ] No controller renders an error by hand. Errors use `render_problem` or `rescue_from`, with a stable `snake_case` `code`.
- [ ] Every new `code` has `title` and `detail` in `en` and `pt-BR`, and a test compares the keys of both files.
- [ ] `errors` stays free of attribute prefixes. The frontend branches only on `code`.
- [ ] All user-facing text comes from i18n (`pt-BR`). Code and identifiers stay in English.

**Tests and quality**

- [ ] Request specs for each new endpoint cover: 401 without a session, 404 for another user's record, 422 as problem+json, and a `pt-BR` variant.
- [ ] `rubocop` and `rspec` are green on every commit.
- [ ] Conventional Commits in English, in small steps approved before implementation.
- [ ] Each new architectural decision gets an ADR in `docs/adr/NNNN-*.md`.
- [ ] `schema.rb` is regenerated and versioned with its migration.

**Before the Render deploy**

- [ ] CI on GitHub Actions: RuboCop, RSpec, `brakeman`, `bundler-audit`, ESLint, `tsc`, Vitest; plus Lefthook, commitlint and release-please.
- [ ] Run `db:migrate` on deploy.
- [ ] Review the `/` cache header, CSP, `config.hosts`, the real client IP behind the proxy and `database.yml`.
- [ ] Document the production variables, with `FORCE_SSL=true` on Render.
- [ ] Confirm Postgres backup and retention on the chosen Render plan.

## 5. Future improvements

- **Docker build cache for gems.** In development, adding a gem rebuilds the backend image and `bundle install` reinstalls every gem, because the `COPY Gemfile Gemfile.lock` layer changes. Options: BuildKit cache mounts (`RUN --mount=type=cache,target=/usr/local/bundle bundle install`) in `backend/Dockerfile.dev`, or a named volume for the bundle path in `docker-compose.yml`. The production `Dockerfile` can use the same cache mount. *Closes with: pre-deploy, or earlier if the wait becomes annoying.*
