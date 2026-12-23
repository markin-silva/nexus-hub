# ADR-0017: Blueprinter for API Serializers

- Status: Accepted
- Date: 2026-12-23

## Context

Controllers built response bodies by hand (`{ id: user.id, email: user.email }`), so the same resource would be repeated, and slowly diverge, across endpoints. The Finance module adds many resources (accounts, transactions, invoices, goals) that appear in several endpoints each. We want one place per resource that defines its JSON, and responses limited to what the frontend needs.

## Decision

- We will use **Blueprinter** (`blueprinter` gem) to serialize every resource. Blueprints live in `app/blueprints/<resource>_blueprint.rb`.
- A blueprint exposes only the fields the frontend uses. A screen that needs more gets a named `view`; the default view is not widened for it.
- Controllers render `render json: XBlueprint.render(record)` (or `render_as_hash` when composing a larger body). They do not build resource hashes inline.
- Blueprints are reused across endpoints: a nested resource uses the other resource's blueprint through `association`.
- Computed values (balances, totals) are passed in with `options` or defined as blueprint fields, so they are written once.
- Error bodies stay in `ApiErrors` (ADR-0015); blueprints are for successful responses.

## Consequences

**Positive:**

- One definition per resource, so signup, login and `/me` cannot drift apart.
- `view` and `association` give reuse without copying fields.
- Small, explicit response bodies that are easy to read in a diff and to document.

**Negative:**

- One more gem and one more layer between model and JSON.
- Fields are named in two places (model attribute and blueprint), which a request spec must cover.

## Alternatives Considered

- **Jbuilder** (Rails views): ships with Rails and fits templates, but its templates are harder to reuse and compose than classes, and it is slower.
- **Alba**: faster and more recent, with a similar API. Blueprinter was chosen for the maintainer's existing familiarity; moving to Alba later would be mechanical.
- **`as_json` on models**: no extra dependency, but couples the API shape to the model and has no views.

## References

- [Blueprinter](https://github.com/procore-oss/blueprinter)
- [Alba](https://github.com/okuramasafumi/alba)
