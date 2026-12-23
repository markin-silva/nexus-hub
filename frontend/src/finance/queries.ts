import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'
import type { Transaction, TransactionFilters, TransactionInput } from './types'

const FINANCE_KEY = ['finance'] as const

export function useAccounts(projectedUntil: string) {
  return useQuery({
    queryKey: [...FINANCE_KEY, 'accounts', projectedUntil],
    queryFn: () => api.listAccounts(projectedUntil),
  })
}

export function useCategories() {
  return useQuery({ queryKey: [...FINANCE_KEY, 'categories'], queryFn: api.listCategories })
}

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: [...FINANCE_KEY, 'transactions', filters],
    queryFn: () => api.listTransactions(filters),
  })
}

export function useTransfers(filters: { from: string; to: string; currency?: string }) {
  return useQuery({
    queryKey: [...FINANCE_KEY, 'transfers', filters],
    queryFn: () => api.listTransfers(filters),
  })
}

export function useDashboard(period: { from: string; to: string }) {
  return useQuery({
    queryKey: [...FINANCE_KEY, 'dashboard', period],
    queryFn: () => api.getDashboard(period),
  })
}

// Every write refreshes all finance queries: balances, lists and totals depend on each other.
function useFinanceMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FINANCE_KEY }),
  })
}

export function useCreateTransaction() {
  return useFinanceMutation(api.createTransaction)
}

export function useUpdateTransaction(id: number) {
  return useFinanceMutation((input: TransactionInput) => api.updateTransaction(id, input))
}

export function useDeleteTransaction() {
  return useFinanceMutation(api.deleteTransaction)
}

export function useCreateAccount() {
  return useFinanceMutation(api.createAccount)
}

export function useCreateTransfer() {
  return useFinanceMutation(api.createTransfer)
}

export function useAdjustPocket() {
  return useFinanceMutation(
    (input: { accountId: number; newBalanceMinor: number; competence: string }) =>
      api.adjustPocket(input.accountId, input.newBalanceMinor, input.competence),
  )
}

// Flips a transaction between paid and pending from the list, keeping its other fields.
export function useTogglePaid() {
  return useFinanceMutation((transaction: Transaction) => {
    const { id, overdue, currency, ...fields } = transaction
    void overdue
    void currency
    return api.updateTransaction(id, {
      ...fields,
      status: transaction.status === 'paid' ? 'pending' : 'paid',
      paid_on: null,
    })
  })
}
