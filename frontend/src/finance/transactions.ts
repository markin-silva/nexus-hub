import type { Transaction } from './types'

// The date a transaction is listed and sorted by: due date, else payment date, else the first
// day of its competence.
export function transactionDate(transaction: Transaction): string {
  return transaction.due_on ?? transaction.paid_on ?? `${transaction.competence}-01`
}

// What the status badge shows: overdue is derived, the rest is stored.
export function statusKey(transaction: Transaction): 'pending' | 'paid' | 'overdue' | 'canceled' {
  return transaction.overdue ? 'overdue' : transaction.status
}
