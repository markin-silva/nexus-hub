import { createContext, useContext } from 'react'
import type { Period } from './period'
import type { Account, Category, Transaction } from './types'

export interface FinanceContextValue {
  // Competence range and the currency every figure is shown in (ADR-0016: no mixing).
  period: Period
  currency: string
  accounts: Account[]
  categories: Category[]
  openTransaction: (transaction?: Transaction) => void
  openTransfer: () => void
  openAccount: () => void
  openAdjust: (account: Account) => void
}

export const FinanceContext = createContext<FinanceContextValue | null>(null)

export function useFinance() {
  const context = useContext(FinanceContext)
  if (!context) throw new Error('useFinance must be used inside the finance layout')
  return context
}
