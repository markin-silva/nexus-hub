import { apiRequest } from '../../api/client'
import type { Account, AccountInput } from '../types'

// Real accounts API (`/api/v1/finance/accounts`). Archived accounts never come back.
export async function listAccounts(): Promise<Account[]> {
  const body = await apiRequest<{ data: Account[] }>('/finance/accounts')
  return body.data
}

export function createAccount(input: AccountInput): Promise<Account> {
  return apiRequest<Account>('/finance/accounts', { method: 'POST', body: JSON.stringify(input) })
}

// Only the name and the kind can change: the currency and the opening balance are fixed.
export function updateAccount(
  id: number,
  input: Pick<AccountInput, 'name' | 'kind'>,
): Promise<Account> {
  return apiRequest<Account>(`/finance/accounts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function archiveAccount(id: number): Promise<void> {
  return apiRequest<void>(`/finance/accounts/${id}`, { method: 'DELETE' })
}
