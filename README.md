# core-hub

Private, self-hosted hub for managing personal life. Data ownership comes first: no tracking, no telemetry, no third-party scripts, and every module exports its data in an open format.

> Status: Phase 1 (foundation). Authentication works end to end; there are no business modules yet. See [Project status](#project-status).

## Stack

- **Backend**: Ruby on Rails 8.1 (API mode), PostgreSQL, RSpec
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, TanStack Query, Vitest
- **Production**: a single Docker image where Rails serves the built frontend (see [ADR-0009](docs/adr/0009-rails-serves-vite-build-api-v1.md) and [ADR-0013](docs/adr/0013-production-container-image.md))

## Layout

```
backend/    Rails API (JSON under /api/v1)
frontend/   React app (Vite)
docs/adr/   Architecture Decision Records
Dockerfile  Production image (frontend build + Rails)
docker-compose.yml  Local development (db + backend + frontend)
```

## Running locally

The recommended way is Docker Compose ([ADR-0010](docs/adr/0010-containerized-development.md)). You only need Docker.

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD
docker compose up --build
```

| Service  | URL                   |
| -------- | --------------------- |
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:3000 |
| Postgres | localhost:5432        |

The backend runs `db:prepare` on start, so the database is created and migrated automatically. Open http://localhost:5173, create an account at `/signup`, and you land on the home page. Vite proxies `/api` to the backend.

Stop with `Ctrl+C`; add `-v` to `docker compose down` to also drop the database volume.

### Without Docker

Versions are pinned in [.tool-versions](.tool-versions) (Ruby 4.0.9, Node 24.22.1) and you need a local PostgreSQL.

```bash
# backend
cd backend
bundle install
bin/rails db:prepare
bin/rails server            # http://localhost:3000

# frontend (another terminal)
cd frontend
npm ci
npm run dev                 # http://localhost:5173
```

## Tests and checks

With Docker Compose:

```bash
docker compose run --rm backend bundle exec rspec
docker compose run --rm backend bundle exec rubocop
docker compose run --rm frontend npm test
docker compose run --rm frontend npm run lint
docker compose run --rm frontend npm run typecheck
docker compose run --rm frontend npm run format:check
```

Run `bin/rails db:prepare RAILS_ENV=test` first if the test database does not exist yet.

## Production image

```bash
docker build -t core-hub .
```

The image builds the frontend, bundles the production gems, and serves everything from Rails on port 3000. Rails expects the usual production configuration through environment variables (for example `RAILS_MASTER_KEY`, the database settings, and the SSL options). The planned target is Render ([ADR-0002](docs/adr/0002-render-paas-deployment.md)); the first deploy has not happened yet.

## Project status

Done:

- Monorepo, Docker development environment, production image
- Rails API with `GET /api/v1/health`, standardized error contract ([ADR-0015](docs/adr/0015-api-error-contract.md))
- Session authentication with rate limiting: `POST /api/v1/users`, `POST/DELETE /api/v1/session`, `GET /api/v1/me` ([ADR-0014](docs/adr/0014-session-authentication-and-rate-limit.md))
- Frontend: API client, session query, route guard, login and signup screens, with tests
- RuboCop, ESLint, Prettier and `tsc` configured; RSpec and Vitest suites

Pending (Phase 1 roadmap):

- Lefthook and commitlint (documented in ADR-0006, not yet in the repo)
- CI/CD with GitHub Actions and release-please
- First deploy to Render

Business modules start only after Phase 1 is running in production.

## Contributing workflow

- Short-lived branches named `<type>/<description>`, merged to `main` through pull requests with rebase merge ([ADR-0011](docs/adr/0011-branch-workflow-repository-hygiene.md)).
- Conventional Commits; releases and the changelog are driven by release-please.
- Never commit secrets. Only `.env.example` files are versioned.
- Architectural decisions live in [docs/adr/](docs/adr/).
