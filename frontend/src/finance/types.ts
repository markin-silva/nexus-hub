// Shapes of the Finance API (docs/finance-spec.md, section 4). Money is an integer in the
// currency's minor unit plus an ISO 4217 code. Competence is "YYYY-MM"; dates are "YYYY-MM-DD".

export type AccountKind = 'checking' | 'pocket'
export type TransactionKind = 'income' | 'expense'
export type TransactionStatus = 'pending' | 'paid' | 'canceled'

export interface Account {
  id: number
  name: string
  kind: AccountKind
  currency: string
  opening_balance_minor: number
  balance_minor: number
  projected_balance_minor: number
}

export interface Category {
  id: number
  name: string
  kind: TransactionKind
}

export interface Transaction {
  id: number
  account_id: number
  category_id: number
  kind: TransactionKind
  status: TransactionStatus
  overdue: boolean
  description: string
  amount_minor: number
  currency: string
  competence: string
  due_on: string | null
  paid_on: string | null
}

export interface Transfer {
  id: number
  from_account_id: number
  to_account_id: number
  amount_minor: number
  currency: string
  occurred_on: string
  description: string | null
}

export interface TransactionInput {
  account_id: number
  category_id: number
  kind: TransactionKind
  status: TransactionStatus
  description: string
  amount_minor: number
  competence: string
  due_on: string | null
  paid_on: string | null
}

export interface AccountInput {
  name: string
  kind: AccountKind
  currency: string
  opening_balance_minor: number
}

export interface TransferInput {
  from_account_id: number
  to_account_id: number
  amount_minor: number
  occurred_on: string
  description: string | null
}

// `overdue` is a derived status: pending and past its due date.
export type StatusFilter = TransactionStatus | 'overdue'

export interface TransactionFilters {
  from: string
  to: string
  currency?: string
  account_id?: number
  category_id?: number
  kind?: TransactionKind
  status?: StatusFilter
  q?: string
}

export interface DashboardCurrency {
  currency: string
  balance_minor: number
  projected_balance_minor: number
  income_minor: number
  expense_minor: number
  result_minor: number
  pending_count: number
  overdue_count: number
  expense_by_category: { category_id: number; name: string; amount_minor: number }[]
  monthly_series: { competence: string; income_minor: number; expense_minor: number }[]
}

export interface Dashboard {
  period: { from: string; to: string }
  currencies: DashboardCurrency[]
}
