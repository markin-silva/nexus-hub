import { z } from 'zod'
import { parseAmount } from './money'
import type { Account, Category } from './types'

// Client-side rules for the finance forms. The server still has the final say (RFC 9457 errors).
// Amounts are typed as text and converted to minor units with the currency of the chosen account,
// so the schemas receive the lists they need to look that up.

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function currencyOf(accounts: Account[], accountId: string): string | undefined {
  return accounts.find((account) => String(account.id) === accountId)?.currency
}

// Adds an issue on `amount` unless the text is a valid amount for the account's currency.
function checkAmount(
  context: z.RefinementCtx,
  text: string,
  currency: string | undefined,
  allowNegative = false,
) {
  if (!currency) return
  const minor = parseAmount(text, currency, allowNegative)
  if (minor === null) {
    context.addIssue({
      code: 'custom',
      path: ['amount'],
      message: 'Informe um valor válido, como 218,90',
    })
  } else if (!allowNegative && minor <= 0) {
    context.addIssue({
      code: 'custom',
      path: ['amount'],
      message: 'O valor deve ser maior que zero',
    })
  }
}

export function makeTransactionSchema(accounts: Account[], categories: Category[]) {
  return z
    .object({
      kind: z.enum(['income', 'expense']),
      description: z
        .string()
        .trim()
        .min(1, { message: 'Informe a descrição' })
        .max(255, { message: 'Use no máximo 255 caracteres' }),
      amount: z.string().min(1, { message: 'Informe o valor' }),
      account_id: z.string().min(1, { message: 'Escolha uma conta' }),
      category_id: z.string().min(1, { message: 'Escolha uma categoria' }),
      status: z.enum(['pending', 'paid', 'canceled']),
      competence: z.string().regex(MONTH, { message: 'Informe a competência' }),
      due_on: z.string(),
      paid_on: z.string(),
    })
    .superRefine((data, context) => {
      if (data.amount) checkAmount(context, data.amount, currencyOf(accounts, data.account_id))

      const category = categories.find((candidate) => String(candidate.id) === data.category_id)
      if (category && category.kind !== data.kind) {
        context.addIssue({
          code: 'custom',
          path: ['category_id'],
          message: `Escolha uma categoria de ${data.kind === 'income' ? 'receita' : 'despesa'}`,
        })
      }
    })
}

export function makeAccountSchema() {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, { message: 'Informe o nome da conta' })
        .max(80, { message: 'Use no máximo 80 caracteres' }),
      kind: z.enum(['checking', 'pocket']),
      currency: z.string().min(1, { message: 'Escolha a moeda' }),
      opening_balance: z.string().min(1, { message: 'Informe o saldo inicial' }),
    })
    .superRefine((data, context) => {
      if (!data.opening_balance) return
      const minor = parseAmount(data.opening_balance, data.currency, true)
      if (minor === null) {
        context.addIssue({
          code: 'custom',
          path: ['opening_balance'],
          message: 'Informe um valor válido, como 1.500,00',
        })
      }
    })
}

export function makeTransferSchema(accounts: Account[]) {
  return z
    .object({
      from_account_id: z.string().min(1, { message: 'Escolha a conta de origem' }),
      to_account_id: z.string().min(1, { message: 'Escolha a conta de destino' }),
      amount: z.string().min(1, { message: 'Informe o valor' }),
      occurred_on: z.string().min(1, { message: 'Informe a data' }),
      description: z.string().max(255, { message: 'Use no máximo 255 caracteres' }),
    })
    .superRefine((data, context) => {
      if (data.amount) checkAmount(context, data.amount, currencyOf(accounts, data.from_account_id))

      if (data.from_account_id && data.from_account_id === data.to_account_id) {
        context.addIssue({
          code: 'custom',
          path: ['to_account_id'],
          message: 'A conta de destino deve ser diferente da origem',
        })
      }

      const from = currencyOf(accounts, data.from_account_id)
      const to = currencyOf(accounts, data.to_account_id)
      if (from && to && from !== to) {
        context.addIssue({
          code: 'custom',
          path: ['to_account_id'],
          message: 'As contas devem ter a mesma moeda',
        })
      }
    })
}

export function makeAdjustSchema(currency: string) {
  return z.object({
    new_balance: z
      .string()
      .min(1, { message: 'Informe o novo valor' })
      .refine((text) => parseAmount(text, currency) !== null, {
        message: 'Informe um valor válido, como 1.500,00',
      }),
  })
}
