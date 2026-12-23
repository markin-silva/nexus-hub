import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AccountInput } from '../types'
import * as api from './api'

const ACCOUNTS_KEY = ['accounts'] as const

export function useAccounts() {
  return useQuery({ queryKey: ACCOUNTS_KEY, queryFn: api.listAccounts })
}

// Balances depend on the accounts, so every write refreshes the list.
function useAccountMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY }),
  })
}

export function useCreateAccount() {
  return useAccountMutation(api.createAccount)
}

export function useUpdateAccount(id: number) {
  return useAccountMutation((input: Pick<AccountInput, 'name' | 'kind'>) =>
    api.updateAccount(id, input),
  )
}

export function useArchiveAccount() {
  return useAccountMutation(api.archiveAccount)
}
