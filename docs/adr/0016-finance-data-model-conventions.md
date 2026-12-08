# ADR-0016: Finance Data Model Conventions

- Status: Accepted
- Date: 2026-12-08

## Context

The Finance module is the first business module. Its conventions (money, time, ownership, deletion, recurrence) will be copied by every later module, so they are fixed once here. The full requirements and schema are in [finance-spec.md](../finance-spec.md). The technical backlog (`docs/technical-backlog.md`) listed the missing ownership scoping, the absence of a money convention and the open time zone question as gaps to close with this module.

## Decision

- **Money**: amounts are stored as integers in the currency's minor unit (`amount_minor bigint`) next to an ISO 4217 code (`currency char(3)`). Amounts are always positive and the `kind` defines the sign. The exponent per currency lives in a Ruby constant. We do not use `float` or loose `decimal`. There are no cross-currency movements in v1, so totals are grouped by currency; exchange rates are a future addition.
- **Time**: instants are `timestamptz` in UTC and displayed in the user's time zone (`users.time_zone`, default `America/Sao_Paulo`). Calendar dates (due, paid, occurred) are `date` without a time zone. Competence is a month, stored as the first day of the month, and is the default axis for filters and totals.
- **Ownership**: every domain table has `user_id bigint NOT NULL` with a foreign key and an index. Controllers read through `current_user.<association>` and never through `Model.find(params[:id])`. A record of another user answers `404`, not `403`. Sharing exists only in the split module and is read-only for participants.
- **Primary keys**: `bigint` auto-increment, as in `users`.
- **Integrity in the database**: required columns are `NOT NULL`; enums are `string` columns with a `CHECK ... IN (...)` constraint (not native PostgreSQL enums); amounts have `CHECK > 0`; structural rules (such as exactly one of account and card) are `CHECK` constraints. Rules that span rows or tables (same currency, same owner) are model validations.
- **Soft delete**: `discarded_at timestamptz` on accounts, cards, categories, transactions, recurrence series and goals. Discarded rows count in no total and uniqueness indexes are partial (`WHERE discarded_at IS NULL`). Hard delete happens only when the account is deleted.
- **Recurrence**: a series materializes 12 months of real transactions, topped up when the module is opened (no background jobs). Edits take a `scope` of `this`, `following` or `all`. Paid occurrences are never changed in bulk.
- **Balances** are computed from transactions with SQL aggregates. No balance column is stored.
- **Categories** are copied per user at signup, so later customization needs no data migration.
- **API**: Finance lives under `/api/v1/finance`, uses cursor pagination, and reports errors through ADR-0015. New codes are `not_found`, `invoice_already_paid` and `invoice_not_paid`.

## Consequences

**Positive:**

- No rounding errors, and a currency-aware model that does not need a migration when rates arrive.
- No day-shift bugs for due dates, and a consistent "today" and month boundary per user.
- Ownership is the default shape of every table, and isolation is easy to test.
- The database rejects invalid rows even when code bypasses the model (console, imports).
- History and balances survive deleting an account or a category.

**Negative:**

- Amounts need formatting with the currency exponent in the frontend.
- Balances are recomputed on each read. This is fine at personal scale and can get a cache later.
- Soft delete requires every query to use the `kept` scope, and uniqueness indexes become partial.
- Materialized recurrences create rows that exist before they are due, and the top-up depends on the user opening the module.
- Per-user category copies duplicate rows (12 to 17 per user).

## Alternatives Considered

- **`decimal(15,2)` for money**: readable in SQL, but fixed at two decimals, so it does not fit currencies such as JPY or BHD. Integer minor units are the convention in payment APIs.
- **Instants in UTC for every date**: uniform, but shifts calendar dates across time zones.
- **UUID primary keys**: harder to enumerate, but isolation is enforced by scoping, and `bigint` keeps indexes smaller and matches `users`.
- **Native PostgreSQL enums**: need migrations to change values, which a `CHECK` does not.
- **Virtual (non-materialized) recurrences**: no stored future rows, but every query, edit and report must merge generated and real rows.
- **A stored balance column**: fast reads, but it can drift from the transactions.
- **Global category table**: no duplication, but customization later would need a data migration.

## References

- [Finance module specification](../finance-spec.md)
- [Stripe: currency minor units](https://docs.stripe.com/currencies)
- [ISO 4217](https://www.iso.org/iso-4217-currency-codes.html)
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)
