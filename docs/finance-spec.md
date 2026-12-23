# Finance Module: v1 Specification

Status: **draft for validation**. Output of the requirements interview of 2026-12-08. Nothing here is implemented. When approved, the decisions are recorded in an ADR (money, ownership, recurrence, soft delete) and the work is split into the phases below, one branch per phase and atomic commits.

## 1. Phases

| Phase | Scope |
| --- | --- |
| 1 | Accounts (checking, pocket), default categories, transactions, transfers, balances, soft delete, export |
| 2 | Credit cards and invoices |
| 3 | Recurring transactions |
| 4 | Budgets and goals |
| 5 | Dashboard (can be built incrementally from phase 1) |
| 6 | Split expenses (Tricount style): contacts, shares, settlements |
| Future | Transaction items (receipts), calculated investment yield, exchange rates and cross-currency totals, installments, attachments, statement import, custom categories and subcategories |

The dashboard grows with each phase: phase 1 already has balances and monthly totals.

## 2. Validated business rules

### Ownership
- Phases 1 to 5 are strictly per user. Every table has `user_id`; every query goes through `current_user.<association>`.
- A record of another user answers **404** (`not_found`), never 403, so existence is not leaked.
- Sharing exists only in the split module (phase 6). A participant who has an account sees the split expense read-only; the owner edits. The participant's share does **not** become a personal expense automatically.

### Money
- Amounts are stored as **integers in the currency's minor unit** (`amount_minor bigint`) plus an **ISO 4217 code** (`currency char(3)`). No `float`, no loose `decimal`.
- The exponent per currency (BRL 2, JPY 0, BHD 3) lives in a Ruby constant that also lists the supported currencies. The API sends and receives minor units, and the frontend formats with `Intl.NumberFormat`.
- Each account has one currency. A transaction copies the currency of its account or card, and the database stores it so reports can group by currency without joins.
- There is **no movement between currencies** in v1: transfers and invoice payments require equal currencies (validated in the model). There are no exchange rates and no base currency; totals are always **grouped by currency**. A future table adds rates without changing existing columns.
- Amounts are always positive (`CHECK amount_minor > 0`). The `kind` defines the sign.

### Time
- Instants (`created_at`, `updated_at`, `discarded_at`) are `timestamptz` in UTC and shown in the user's time zone (`users.time_zone`, default `America/Sao_Paulo`).
- Calendar dates (`due_on`, `paid_on`, `occurred_on`, `competence_on`, `closing_on`) are `date` with no time zone, because storing "the 10th" as an instant in UTC could display as the 9th or 11th.
- The user's time zone defines "today" (overdue check) and the month boundaries of filters.
- **Competence** is a month. It is stored as the first day of the month (`CHECK extract(day from competence_on) = 1`) and appears in the API as `"2026-12"`. It is the default axis for filters, totals, budgets and the dashboard.
- Only `competence_on` is required. `due_on`, `paid_on` and `occurred_on` are optional. When a transaction is marked as paid, the API defaults `paid_on` to the user's today.

### Transaction status
- Stored: `pending`, `paid`, `canceled`. **Overdue is derived**: `pending` and `due_on < today` in the user's time zone.
- **Current balance** of an account = opening balance + paid income − paid expenses + transfers in − transfers out − paid invoices charged to the account.
- **Projected balance** (up to a date) = current balance + pending income − pending expenses with `due_on` (or, without it, `competence_on`) up to that date − unpaid invoices due up to that date and charged to the account.
- `canceled` affects no total. Balances are computed from the transactions with SQL aggregates, with no stored balance column.
- Editing paid transactions is allowed (to fix mistakes). Deleting is a soft delete (`discarded_at`); discarded rows count in no total.

### Accounts and pockets
- `kind`: `checking` (several allowed) or `pocket` (the "caixinha" of the investment scope).
- A pocket has no calculated yield in v1. Contributions and withdrawals are **transfers**. "Set current value" in the UI creates an income (category Rendimentos) or an expense (category Outros) for the difference, so the balance stays a pure sum of transactions.
- Accounts can be archived (soft delete) and keep their history.

### Credit cards and invoices
- A card has a currency, `closing_day` and `due_day` (1 to 28) and an optional default account to pay from.
- A card purchase is a transaction with `credit_card_id` and no `account_id`. Exactly one of the two is set (`CHECK num_nonnulls(account_id, credit_card_id) = 1`). It requires `occurred_on` and has status `paid` by default (the purchase happened). Its cash effect on an account happens only when the invoice is paid.
- Invoices are **derived from the card cycle**, never created by hand. A purchase on or before the closing day belongs to the cycle closing that month; after it, to the next. The invoice is created on the first purchase that falls in it. If `due_day <= closing_day`, the due date is in the following month.
- Paying an invoice records the paying account, the date and the amount. It debits the account but is **not an expense** (the purchases already are), so nothing is counted twice. Unpaying an invoice is allowed.
- Credit limit and available limit are out of scope (future).

### Recurrence
- A **series** with monthly or yearly frequency, a day of month (clamped to the last day of short months), a start, an optional end and a fixed amount.
- Creating a series **materializes** 12 months ahead as real transactions linked to the series. The window is topped up when the finance module is opened (no background job).
- Occurrences with a variable value (electricity, water) are launched manually and are not part of a series.
- Editing or deleting an occurrence asks for a `scope`:
  - `this`: only this occurrence. It stays linked to the series and is flagged `series_override`, so top-ups do not recreate it.
  - `following`: the series is split. The old one ends before this occurrence and a new one starts here with the new rules. Unpaid future occurrences are moved to the new series.
  - `all`: changes the series and every unpaid, non-overridden occurrence.
- Paid occurrences are never changed in bulk.

### Categories
- A fixed default list, **copied per user at signup** (one row per user), so personalization and subcategories later need no data migration. Each has a `kind` (income or expense) and an optional `system_key`.
- Expense: Moradia, Alimentação, Mercado, Transporte, Saúde, Educação, Lazer, Compras, Assinaturas, Impostos e taxas, Viagem, Outros.
- Income: Salário, Rendimentos, Reembolso, Presente, Outros.
- Phase 1 does not expose category creation or editing in the API; archiving is also out of scope.

### Budgets and goals
- **Budget**: a monthly amount per expense category, in one currency, compared with the realized amount of the competence month. Leftovers do not roll over. Changing the amount also changes how past months compare (no history in v1).
- **Goal**: target amount and optional target date, linked to a pocket. Progress is the pocket balance divided by the target.

### Split expenses (phase 6, outline)
- Participants are **contacts**: people without an account (name only) or linked to a user (`linked_user_id`). Each user owns a contact list that includes a "self" contact.
- A split expense is standalone (no group): payer, total, and one share per contact. Presets in the UI (equal, 50/50 and so on) only fill percentages; the stored rule is a percentage in basis points (`share_bps`, 0 to 10000, summing to 10000, validated in the model). Share amounts are computed with the largest-remainder method so the cents add up exactly.
- **Settlements** record "X paid Y" between contacts. Balances between people are derived from shares and settlements.
- Detailed design is deferred to phase 6, but `contacts` and ownership follow the rules above.

### Cross-cutting
- Export: every resource is exportable (ADR-0007). JSON for the full dataset and CSV for transactions.
- Soft delete (`discarded_at`) on accounts, cards, categories, transactions, series and goals. Hard delete only through account deletion.
- No audit table in v1; `updated_at` is maintained.
- Future "items" (receipts) will be a child table `transaction_items`; `transactions.amount_minor` stays the total. No schema work is needed now.

## 3. Database model

Conventions: `bigint` auto-increment primary keys; every domain table has `user_id bigint NOT NULL`, a foreign key and an index; `created_at` and `updated_at` are `NOT NULL`; `discarded_at timestamptz` where noted; `currency` columns carry `CHECK (currency ~ '^[A-Z]{3}$')`; all enums are `string` with a `CHECK ... IN (...)` constraint (not native enums).

### Change to `users`
| Column | Type | Notes |
| --- | --- | --- |
| `time_zone` | `string NOT NULL DEFAULT 'America/Sao_Paulo'` | Must be a valid `ActiveSupport::TimeZone` name (model validation). |

### `accounts` (phase 1)
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | bigint | NOT NULL, FK, index |
| `name` | string | NOT NULL, length 1..80 |
| `kind` | string | NOT NULL, `IN ('checking','pocket')` |
| `currency` | char(3) | NOT NULL |
| `opening_balance_minor` | bigint | NOT NULL DEFAULT 0 (may be negative) |
| `discarded_at` | timestamptz | |

Indexes: `(user_id)`; unique `(user_id, lower(name))` where `discarded_at IS NULL`.

### `categories` (phase 1)
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | bigint | NOT NULL, FK, index |
| `name` | string | NOT NULL, length 1..60 |
| `kind` | string | NOT NULL, `IN ('income','expense')` |
| `system_key` | string | nullable |
| `position` | integer | NOT NULL DEFAULT 0 |
| `discarded_at` | timestamptz | |

Index: unique `(user_id, kind, lower(name))` where `discarded_at IS NULL`.

### `transactions` (phase 1; card columns used from phase 2, series columns from phase 3)
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | bigint | NOT NULL, FK |
| `account_id` | bigint | FK nullable |
| `credit_card_id` | bigint | FK nullable (phase 2) |
| `invoice_id` | bigint | FK nullable (phase 2) |
| `category_id` | bigint | NOT NULL, FK |
| `recurrence_series_id` | bigint | FK nullable (phase 3) |
| `series_override` | boolean | NOT NULL DEFAULT false |
| `kind` | string | NOT NULL, `IN ('income','expense')` |
| `status` | string | NOT NULL DEFAULT 'pending', `IN ('pending','paid','canceled')` |
| `description` | string | NOT NULL, length 1..255 |
| `amount_minor` | bigint | NOT NULL, `CHECK > 0` |
| `currency` | char(3) | NOT NULL |
| `competence_on` | date | NOT NULL, `CHECK extract(day from competence_on) = 1` |
| `due_on` | date | nullable |
| `paid_on` | date | nullable |
| `occurred_on` | date | nullable; required for card purchases |
| `discarded_at` | timestamptz | |

Checks:
- `num_nonnulls(account_id, credit_card_id) = 1`.
- `invoice_id IS NULL OR credit_card_id IS NOT NULL`.
- `credit_card_id IS NULL OR (kind = 'expense' AND occurred_on IS NOT NULL)` (phase 2).

Model validations (cannot be a single-row `CHECK`): the currency equals that of the account or card; the category `kind` equals the transaction `kind`; the account, card and category belong to the same user.

Indexes: `(user_id, competence_on)`; `(account_id, status)`; `(credit_card_id, invoice_id)`; `(category_id)`; `(user_id, due_on)` partial where `status = 'pending'`; unique `(recurrence_series_id, competence_on)` where `recurrence_series_id IS NOT NULL`.

### `transfers` (phase 1)
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | bigint | NOT NULL, FK |
| `from_account_id` | bigint | NOT NULL, FK |
| `to_account_id` | bigint | NOT NULL, FK |
| `amount_minor` | bigint | NOT NULL, `CHECK > 0` |
| `currency` | char(3) | NOT NULL |
| `occurred_on` | date | NOT NULL |
| `description` | string | nullable, length <= 255 |
| `discarded_at` | timestamptz | |

Checks: `from_account_id <> to_account_id`. Model: both accounts belong to the user and share the transfer currency. Transfers are always effective (no pending state in v1). Indexes: `(user_id, occurred_on)`, `(from_account_id)`, `(to_account_id)`.

### `credit_cards` (phase 2)
`user_id`, `name` NOT NULL, `currency` NOT NULL, `closing_day smallint NOT NULL CHECK 1..28`, `due_day smallint NOT NULL CHECK 1..28`, `default_payment_account_id` FK nullable, `discarded_at`. Unique `(user_id, lower(name))` where not discarded.

### `invoices` (phase 2)
| Column | Type | Constraints |
| --- | --- | --- |
| `user_id` | bigint | NOT NULL, FK |
| `credit_card_id` | bigint | NOT NULL, FK |
| `reference_month` | date | NOT NULL, first day of the due month |
| `closing_on` | date | NOT NULL |
| `due_on` | date | NOT NULL, `CHECK due_on > closing_on` |
| `paid_on` | date | nullable |
| `paid_amount_minor` | bigint | nullable, `CHECK > 0` |
| `paid_from_account_id` | bigint | FK nullable |

Check: `(paid_on IS NULL) = (paid_amount_minor IS NULL) AND (paid_on IS NULL) = (paid_from_account_id IS NULL)`. Unique `(credit_card_id, reference_month)`. The invoice total is `SUM(transactions.amount_minor)` over its purchases and is not stored. `currency` comes from the card.

### `recurrence_series` (phase 3)
`user_id`, `account_id` / `credit_card_id` (same exactly-one check), `category_id` NOT NULL, `kind`, `description` NOT NULL, `amount_minor` NOT NULL > 0, `currency`, `frequency` `IN ('monthly','yearly')`, `day_of_month smallint NOT NULL CHECK 1..31`, `starts_on date NOT NULL`, `ends_on date` (`CHECK ends_on >= starts_on`), `generated_until date NOT NULL`, `discarded_at`.

### `budgets` and `goals` (phase 4)
- `budgets`: `user_id`, `category_id` NOT NULL (expense categories only, model), `currency`, `amount_minor NOT NULL > 0`. Unique `(user_id, category_id, currency)`.
- `goals`: `user_id`, `account_id` NOT NULL (pocket only, model), `name` NOT NULL, `target_amount_minor NOT NULL > 0`, `currency` (equals the account), `target_on date` nullable, `discarded_at`.

### Split module tables (phase 6, outline)
`contacts(user_id, name NOT NULL, linked_user_id FK nullable, is_self boolean)`, `split_expenses(user_id, description, total_amount_minor, currency, occurred_on, payer_contact_id, transaction_id nullable)`, `split_shares(split_expense_id, contact_id, share_bps, amount_minor)`, `settlements(user_id, from_contact_id, to_contact_id, amount_minor, currency, settled_on)`. Read access for linked users goes through `contacts.linked_user_id = current_user.id`.

## 4. API contract

Base path `/api/v1/finance`. All endpoints require a session. JSON in and out; field names are `snake_case`. Money is `amount_minor` (integer) plus `currency`. Dates are `"YYYY-MM-DD"`, competence is `"YYYY-MM"`, instants are ISO 8601 UTC. Lists return `{ "data": [...], "next_cursor": "..." | null }` (cursor pagination, `limit` default 50, max 200). Deleting means soft delete and answers `204`. Locale follows `Accept-Language`.

### Endpoints

| Phase | Method and path | Purpose |
| --- | --- | --- |
| 1 | `GET /accounts`, `POST /accounts` | List (with balances) and create |
| 1 | `GET/PATCH/DELETE /accounts/:id` | Read, update, archive |
| 1 | `GET /categories` | List (`?kind=`). Read-only in v1 |
| 1 | `GET /transactions` | Filters: `from`, `to` (competence months), `account_id`, `credit_card_id`, `category_id`, `kind`, `status`, `overdue=true`, `q`, `cursor`, `limit` |
| 1 | `POST /transactions` | Create |
| 1 | `GET/PATCH/DELETE /transactions/:id` | Read, update, delete. `PATCH` and `DELETE` accept `scope=this\|following\|all` for series members |
| 1 | `GET/POST /transfers`, `GET/PATCH/DELETE /transfers/:id` | Transfers between accounts |
| 1 | `PATCH /me` | Update `time_zone` (existing `/me` resource) |
| 1 | `GET /export` | Full JSON export. `GET /transactions.csv` for CSV |
| 2 | `GET/POST /credit_cards`, `GET/PATCH/DELETE /credit_cards/:id` | Cards |
| 2 | `GET /credit_cards/:id/invoices`, `GET /invoices/:id` | Invoices and their purchases |
| 2 | `POST /invoices/:id/payment`, `DELETE /invoices/:id/payment` | Pay and unpay |
| 3 | `GET/POST /recurrences`, `GET/PATCH/DELETE /recurrences/:id` | Series (`PATCH`/`DELETE` here act on `all`) |
| 4 | `GET/POST /budgets`, `PATCH/DELETE /budgets/:id` | `GET ?month=2026-12` includes `spent_minor` |
| 4 | `GET/POST /goals`, `GET/PATCH/DELETE /goals/:id` | Includes `progress` |
| 5 | `GET /dashboard?from=2026-12&to=2026-12` | Indicators, grouped by currency |
| 6 | `/contacts`, `/split_expenses`, `/settlements`, `GET /split_balances` | Outlined only |

### Examples

`POST /api/v1/finance/accounts`
```json
{ "name": "Nubank", "kind": "checking", "currency": "BRL", "opening_balance_minor": 150000 }
```
`201`
```json
{
  "id": 3, "name": "Nubank", "kind": "checking", "currency": "BRL",
  "opening_balance_minor": 150000,
  "balance_minor": 150000, "projected_balance_minor": 150000,
  "created_at": "2026-12-08T14:03:00Z"
}
```

`POST /api/v1/finance/transactions`
```json
{
  "account_id": 3, "category_id": 7, "kind": "expense", "status": "pending",
  "description": "Conta de luz", "amount_minor": 21890, "currency": "BRL",
  "competence": "2026-12", "due_on": "2026-12-15"
}
```
`201`
```json
{
  "id": 41, "account_id": 3, "credit_card_id": null, "invoice_id": null,
  "category_id": 7, "recurrence_series_id": null,
  "kind": "expense", "status": "pending", "overdue": false,
  "description": "Conta de luz", "amount_minor": 21890, "currency": "BRL",
  "competence": "2026-12", "due_on": "2026-12-15", "paid_on": null, "occurred_on": null,
  "created_at": "2026-12-08T14:05:11Z", "updated_at": "2026-12-08T14:05:11Z"
}
```

`PATCH /api/v1/finance/transactions/41` (mark as paid)
```json
{ "status": "paid", "paid_on": "2026-12-14" }
```

`PATCH /api/v1/finance/transactions/52?scope=following` (series occurrence)
```json
{ "amount_minor": 5990 }
```

`POST /api/v1/finance/recurrences`
```json
{
  "account_id": 3, "category_id": 9, "kind": "expense",
  "description": "Streaming", "amount_minor": 3990, "currency": "BRL",
  "frequency": "monthly", "day_of_month": 5, "starts_on": "2026-12-05", "ends_on": null
}
```
`201` returns the series plus `"generated_until": "2027-11-05"`.

`POST /api/v1/finance/transfers`
```json
{ "from_account_id": 3, "to_account_id": 4, "amount_minor": 50000, "currency": "BRL", "occurred_on": "2026-12-08" }
```

`POST /api/v1/finance/invoices/12/payment`
```json
{ "account_id": 3, "paid_on": "2026-12-10" }
```
`paid_amount_minor` is the invoice total at payment time.

`GET /api/v1/finance/dashboard?from=2026-12&to=2026-12` → `200`
```json
{
  "period": { "from": "2026-12", "to": "2026-12" },
  "currencies": [
    {
      "currency": "BRL",
      "balance_minor": 1820000,
      "projected_balance_minor": 1450000,
      "income_minor": 900000,
      "expense_minor": 612000,
      "result_minor": 288000,
      "pending_count": 7, "overdue_count": 1,
      "expense_by_category": [
        { "category_id": 7, "name": "Moradia", "amount_minor": 320000 }
      ],
      "open_invoices": [
        { "id": 12, "credit_card_id": 2, "due_on": "2026-12-10", "total_minor": 154200 }
      ],
      "monthly_series": [
        { "competence": "2026-12", "income_minor": 900000, "expense_minor": 612000 }
      ],
      "pockets_balance_minor": 500000
    }
  ]
}
```

### Errors (RFC 9457, same contract as ADR-0015)

`422` validation (new codes keep the existing shape; `errors` has no attribute prefix)
```json
{
  "type": "about:blank", "title": "Validação falhou", "status": 422,
  "detail": "Alguns campos são inválidos.", "code": "validation_failed",
  "errors": {
    "amount_minor": ["deve ser maior que 0"],
    "currency": ["deve ser igual à moeda da conta"]
  }
}
```

`404` for a missing or foreign record (new code `not_found`, handles `RecordNotFound`)
```json
{
  "type": "about:blank", "title": "Não encontrado", "status": 404,
  "detail": "O recurso solicitado não foi encontrado.", "code": "not_found"
}
```

`409` for a state conflict (new codes: `invoice_already_paid`, `invoice_not_paid`)
```json
{
  "type": "about:blank", "title": "Conflito", "status": 409,
  "detail": "Esta fatura já foi paga.", "code": "invoice_already_paid"
}
```

`400` for an invalid filter or scope (`bad_request`)
```json
{
  "type": "about:blank", "title": "Requisição inválida", "status": 400,
  "detail": "O parâmetro scope deve ser this, following ou all.", "code": "bad_request"
}
```

### Backlog gaps closed along the way
- Phase 1: `RecordNotFound` in `ApiErrors`, `rails-i18n`, the locale key parity spec, ownership scoping spec pattern, first `CHECK` constraints and soft delete convention.
- Phase 3: `RecordNotUnique` handling (series top-up races).

## 5. Open points to confirm
1. `paid_on` is a `date` (not an instant), so you can backdate a payment.
2. A card purchase is `paid` from the start and affects an account only through its invoice payment.
3. Foreign records answer `404`.
4. Cursor pagination on lists.
5. Category management (create, edit, archive) is not exposed in v1.
