// PROTOTYPE: an in-memory stand-in for the Finance API, so the screens can be validated before
// the backend exists. It follows the contract in docs/finance-spec.md and keeps the same async
// signatures as the real client will have, so replacing it means swapping this file for
// `apiRequest` calls. Data lives in memory and resets on reload.
import { ApiError } from '../api/client'
import { addMonths, currentMonth, lastDayOfMonth, todayIn } from './dates'
import type {
  Account,
  AccountInput,
  Category,
  Dashboard,
  Transaction,
  TransactionFilters,
  TransactionInput,
  TransactionKind,
  Transfer,
  TransferInput,
} from './types'

interface StoredTransaction extends Omit<Transaction, 'overdue' | 'currency'> {
  discarded: boolean
}
interface StoredAccount extends Omit<Account, 'balance_minor' | 'projected_balance_minor'> {
  discarded: boolean
}
interface StoredTransfer extends TransferInput {
  id: number
}

const EXPENSE_CATEGORIES = [
  'Moradia',
  'Alimentação',
  'Mercado',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Compras',
  'Assinaturas',
  'Impostos e taxas',
  'Viagem',
  'Outros',
]
const INCOME_CATEGORIES = ['Salário', 'Rendimentos', 'Reembolso', 'Presente', 'Outros']

let db = createSeed()

export function resetMockDb() {
  db = createSeed()
}

function createSeed() {
  const categories: Category[] = [
    ...EXPENSE_CATEGORIES.map((name) => ({ name, kind: 'expense' as const })),
    ...INCOME_CATEGORIES.map((name) => ({ name, kind: 'income' as const })),
  ].map((category, index) => ({ id: index + 1, ...category }))

  const categoryId = (name: string, kind: TransactionKind) =>
    categories.find((category) => category.name === name && category.kind === kind)!.id

  const accounts: StoredAccount[] = [
    { id: 1, name: 'Nubank', kind: 'checking', currency: 'BRL', opening_balance_minor: 150000 },
    { id: 2, name: 'Itaú', kind: 'checking', currency: 'BRL', opening_balance_minor: 300000 },
    {
      id: 3,
      name: 'Reserva de emergência',
      kind: 'pocket',
      currency: 'BRL',
      opening_balance_minor: 1000000,
    },
    { id: 4, name: 'Wise', kind: 'checking', currency: 'USD', opening_balance_minor: 80000 },
    { id: 5, name: 'Viagem 2027', kind: 'pocket', currency: 'BRL', opening_balance_minor: 420000 },
  ].map((account) => ({
    ...account,
    kind: account.kind as StoredAccount['kind'],
    discarded: false,
  }))

  const month = currentMonth()
  const previous = addMonths(month, -1)
  const next = addMonths(month, 1)
  const day = (m: string, d: number) => `${m}-${String(d).padStart(2, '0')}`

  type Seed = Omit<StoredTransaction, 'id' | 'discarded'>
  const make = (
    account_id: number,
    kind: TransactionKind,
    category: string,
    description: string,
    amount_minor: number,
    competence: string,
    due: number | null,
    paid: number | null,
  ): Seed => ({
    account_id,
    category_id: categoryId(category, kind),
    kind,
    status: paid ? 'paid' : 'pending',
    description,
    amount_minor,
    competence,
    due_on: due ? day(competence, due) : null,
    paid_on: paid ? day(competence, paid) : null,
  })

  const seeds: Seed[] = [
    make(1, 'income', 'Salário', 'Salário', 650000, previous, 5, 5),
    make(1, 'expense', 'Moradia', 'Aluguel', 180000, previous, 10, 10),
    make(1, 'expense', 'Mercado', 'Supermercado', 38750, previous, null, 18),
    make(1, 'income', 'Salário', 'Salário', 650000, month, 5, 5),
    make(1, 'expense', 'Moradia', 'Aluguel', 180000, month, 10, null),
    make(1, 'expense', 'Moradia', 'Internet', 12990, month, 5, null),
    make(1, 'expense', 'Moradia', 'Conta de luz', 21890, month, 15, null),
    make(2, 'expense', 'Mercado', 'Supermercado', 42310, month, null, 2),
    make(2, 'expense', 'Assinaturas', 'Streaming', 3990, month, 5, 5),
    make(2, 'expense', 'Saúde', 'Plano de saúde', 54000, month, 20, null),
    make(4, 'income', 'Salário', 'Freelance', 45000, month, 25, null),
    make(4, 'expense', 'Assinaturas', 'Hospedagem na nuvem', 2900, month, 12, 12),
    {
      ...make(1, 'expense', 'Lazer', 'Ingresso do show', 28000, month, 12, null),
      status: 'canceled',
    },
    make(1, 'income', 'Salário', 'Salário', 650000, next, 5, null),
    make(1, 'expense', 'Moradia', 'Aluguel', 180000, next, 10, null),
  ]

  return {
    categories,
    accounts,
    transactions: seeds.map((seed, index) => ({ id: index + 1, discarded: false, ...seed })),
    transfers: [
      {
        id: 1,
        from_account_id: 1,
        to_account_id: 3,
        amount_minor: 50000,
        occurred_on: day(previous, 28),
        description: 'Aporte na reserva',
      },
    ] as StoredTransfer[],
    nextId: { account: 6, transaction: seeds.length + 1, transfer: 2 },
  }
}

function problem(
  status: number,
  code: string,
  title: string,
  detail?: string,
  errors?: Record<string, string[]>,
) {
  return new ApiError({ type: 'about:blank', title, status, code, detail, errors })
}

function notFound() {
  return problem(404, 'not_found', 'Não encontrado', 'O recurso solicitado não foi encontrado.')
}

function invalid(errors: Record<string, string[]>) {
  return problem(
    422,
    'validation_failed',
    'Validação falhou',
    'Alguns campos são inválidos.',
    errors,
  )
}

function activeAccount(id: number): StoredAccount {
  const account = db.accounts.find((candidate) => candidate.id === id && !candidate.discarded)
  if (!account) throw invalid({ account_id: ['não encontrada'] })
  return account
}

function toTransaction(stored: StoredTransaction): Transaction {
  const account = db.accounts.find((candidate) => candidate.id === stored.account_id)!
  const overdue = stored.status === 'pending' && !!stored.due_on && stored.due_on < todayIn()
  const { discarded, ...rest } = stored
  void discarded
  return { ...rest, currency: account.currency, overdue }
}

function toAccount(stored: StoredAccount, projectedUntil: string): Account {
  const endOfMonth = projectedUntil
  let balance = stored.opening_balance_minor
  let projected = 0

  for (const transaction of db.transactions) {
    if (transaction.account_id !== stored.id || transaction.discarded) continue
    const sign = transaction.kind === 'income' ? 1 : -1
    if (transaction.status === 'paid') balance += sign * transaction.amount_minor
    if (transaction.status === 'pending') {
      const date = transaction.due_on ?? lastDayOfMonth(transaction.competence)
      if (date <= endOfMonth) projected += sign * transaction.amount_minor
    }
  }
  for (const transfer of db.transfers) {
    if (transfer.to_account_id === stored.id) balance += transfer.amount_minor
    if (transfer.from_account_id === stored.id) balance -= transfer.amount_minor
  }

  const { discarded, ...rest } = stored
  void discarded
  return { ...rest, balance_minor: balance, projected_balance_minor: balance + projected }
}

// `projectedUntil` (YYYY-MM-DD) is the date the projected balance runs up to; it defaults to the
// end of the current month.
export async function listAccounts(
  projectedUntil: string = lastDayOfMonth(currentMonth()),
): Promise<Account[]> {
  return db.accounts
    .filter((account) => !account.discarded)
    .map((account) => toAccount(account, projectedUntil))
}

export async function createAccount(input: AccountInput): Promise<Account> {
  const duplicate = db.accounts.some(
    (account) => !account.discarded && account.name.toLowerCase() === input.name.toLowerCase(),
  )
  if (duplicate) throw invalid({ name: ['já está em uso'] })

  const stored: StoredAccount = { id: db.nextId.account++, discarded: false, ...input }
  db.accounts.push(stored)
  return toAccount(stored, lastDayOfMonth(currentMonth()))
}

export async function listCategories(): Promise<Category[]> {
  return db.categories
}

export async function listTransactions(filters: TransactionFilters): Promise<Transaction[]> {
  const query = filters.q?.trim().toLowerCase()

  return db.transactions
    .filter((transaction) => !transaction.discarded)
    .map(toTransaction)
    .filter(
      (transaction) =>
        transaction.competence >= filters.from && transaction.competence <= filters.to,
    )
    .filter((transaction) => !filters.currency || transaction.currency === filters.currency)
    .filter((transaction) => !filters.account_id || transaction.account_id === filters.account_id)
    .filter(
      (transaction) => !filters.category_id || transaction.category_id === filters.category_id,
    )
    .filter((transaction) => !filters.kind || transaction.kind === filters.kind)
    .filter((transaction) => {
      if (!filters.status) return true
      if (filters.status === 'overdue') return transaction.overdue
      return transaction.status === filters.status
    })
    .filter((transaction) => !query || transaction.description.toLowerCase().includes(query))
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)) || b.id - a.id)
}

function sortKey(transaction: Transaction): string {
  return transaction.due_on ?? transaction.paid_on ?? `${transaction.competence}-01`
}

export async function getTransaction(id: number): Promise<Transaction> {
  const stored = db.transactions.find((candidate) => candidate.id === id && !candidate.discarded)
  if (!stored) throw notFound()
  return toTransaction(stored)
}

function validateTransaction(input: TransactionInput) {
  activeAccount(input.account_id)
  const category = db.categories.find((candidate) => candidate.id === input.category_id)
  if (!category) throw invalid({ category_id: ['não encontrada'] })
  if (category.kind !== input.kind)
    throw invalid({ category_id: ['deve ser do mesmo tipo do lançamento'] })
  if (input.amount_minor <= 0) throw invalid({ amount_minor: ['deve ser maior que 0'] })
}

// Marking as paid fills the payment date with today when none is given; going back to
// pending clears it.
function settlePaidOn(input: TransactionInput): string | null {
  if (input.status !== 'paid') return null
  return input.paid_on ?? todayIn()
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  validateTransaction(input)
  const stored: StoredTransaction = {
    id: db.nextId.transaction++,
    discarded: false,
    ...input,
    paid_on: settlePaidOn(input),
  }
  db.transactions.push(stored)
  return toTransaction(stored)
}

export async function updateTransaction(id: number, input: TransactionInput): Promise<Transaction> {
  const stored = db.transactions.find((candidate) => candidate.id === id && !candidate.discarded)
  if (!stored) throw notFound()
  validateTransaction(input)
  Object.assign(stored, input, { paid_on: settlePaidOn(input) })
  return toTransaction(stored)
}

export async function deleteTransaction(id: number): Promise<void> {
  const stored = db.transactions.find((candidate) => candidate.id === id && !candidate.discarded)
  if (!stored) throw notFound()
  stored.discarded = true
}

export async function createTransfer(input: TransferInput): Promise<void> {
  const from = activeAccount(input.from_account_id)
  const to = activeAccount(input.to_account_id)
  if (from.id === to.id) throw invalid({ to_account_id: ['deve ser diferente da conta de origem'] })
  if (from.currency !== to.currency)
    throw invalid({ to_account_id: ['deve ter a mesma moeda da origem'] })
  if (input.amount_minor <= 0) throw invalid({ amount_minor: ['deve ser maior que 0'] })

  db.transfers.push({ id: db.nextId.transfer++, ...input })
}

export async function listTransfers(filters: {
  from: string
  to: string
  currency?: string
}): Promise<Transfer[]> {
  return db.transfers
    .map((transfer): Transfer => {
      const from = db.accounts.find((account) => account.id === transfer.from_account_id)!
      return { ...transfer, currency: from.currency }
    })
    .filter((transfer) => {
      const month = transfer.occurred_on.slice(0, 7)
      return month >= filters.from && month <= filters.to
    })
    .filter((transfer) => !filters.currency || transfer.currency === filters.currency)
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || b.id - a.id)
}

// Sets a pocket's balance by recording the difference as a transaction (income in Rendimentos
// or expense in Outros), so a balance stays a pure sum of transactions (finance-spec, Accounts).
export async function adjustPocket(
  accountId: number,
  newBalanceMinor: number,
  competence: string,
): Promise<void> {
  const account = activeAccount(accountId)
  if (account.kind !== 'pocket') throw invalid({ account_id: ['deve ser uma caixinha'] })

  const difference =
    newBalanceMinor - toAccount(account, lastDayOfMonth(currentMonth())).balance_minor
  if (difference === 0) return

  const gain = difference > 0
  const kind: TransactionKind = gain ? 'income' : 'expense'
  const category = db.categories.find(
    (candidate) => candidate.kind === kind && candidate.name === (gain ? 'Rendimentos' : 'Outros'),
  )!

  await createTransaction({
    account_id: accountId,
    category_id: category.id,
    kind,
    status: 'paid',
    description: gain ? 'Ajuste de rendimento (caixinha)' : 'Ajuste de saldo (caixinha)',
    amount_minor: Math.abs(difference),
    competence,
    due_on: null,
    paid_on: todayIn(),
  })
}

// Mirrors GET /dashboard: one block per currency, never converted between them.
export async function getDashboard(period: { from: string; to: string }): Promise<Dashboard> {
  const accounts = await listAccounts(lastDayOfMonth(period.to))
  const currencies = [...new Set(accounts.map((account) => account.currency))]

  const inRange = (from: string, to: string, currency: string) =>
    db.transactions
      .filter((transaction) => !transaction.discarded && transaction.status !== 'canceled')
      .map(toTransaction)
      .filter(
        (transaction) =>
          transaction.currency === currency &&
          transaction.competence >= from &&
          transaction.competence <= to,
      )

  const sum = (list: Transaction[], kind: TransactionKind) =>
    list
      .filter((transaction) => transaction.kind === kind)
      .reduce((total, t) => total + t.amount_minor, 0)

  return {
    period,
    currencies: currencies.map((currency) => {
      const own = accounts.filter((account) => account.currency === currency)
      const list = inRange(period.from, period.to, currency)
      const income = sum(list, 'income')
      const expense = sum(list, 'expense')

      const byCategory = new Map<number, number>()
      for (const transaction of list.filter((t) => t.kind === 'expense')) {
        byCategory.set(
          transaction.category_id,
          (byCategory.get(transaction.category_id) ?? 0) + transaction.amount_minor,
        )
      }

      return {
        currency,
        balance_minor: own.reduce((total, account) => total + account.balance_minor, 0),
        projected_balance_minor: own.reduce(
          (total, account) => total + account.projected_balance_minor,
          0,
        ),
        income_minor: income,
        expense_minor: expense,
        result_minor: income - expense,
        pending_count: list.filter((transaction) => transaction.status === 'pending').length,
        overdue_count: list.filter((transaction) => transaction.overdue).length,
        expense_by_category: [...byCategory.entries()]
          .map(([category_id, amount_minor]) => ({
            category_id,
            name: db.categories.find((category) => category.id === category_id)?.name ?? 'Outros',
            amount_minor,
          }))
          .sort((a, b) => b.amount_minor - a.amount_minor),
        monthly_series: [-2, -1, 0].map((offset) => {
          const competence = addMonths(period.to, offset)
          const month = inRange(competence, competence, currency)
          return {
            competence,
            income_minor: sum(month, 'income'),
            expense_minor: sum(month, 'expense'),
          }
        }),
      }
    }),
  }
}

// Mirrors GET /transactions.csv and GET /export (ADR-0007).
export async function exportCsv(): Promise<string> {
  const header =
    'id,description,kind,status,amount_minor,currency,competence,due_on,paid_on,account,category'
  const rows = db.transactions
    .filter((transaction) => !transaction.discarded)
    .map(toTransaction)
    .map((transaction) => {
      const account = db.accounts.find((candidate) => candidate.id === transaction.account_id)
      const category = db.categories.find((candidate) => candidate.id === transaction.category_id)
      const cells = [
        transaction.id,
        transaction.description,
        transaction.kind,
        transaction.status,
        transaction.amount_minor,
        transaction.currency,
        transaction.competence,
        transaction.due_on ?? '',
        transaction.paid_on ?? '',
        account?.name ?? '',
        category?.name ?? '',
      ]
      // Quote every cell and double inner quotes (RFC 4180).
      return cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')
    })
  return [header, ...rows].join('\n')
}

export async function exportJson(): Promise<string> {
  const accounts = await listAccounts()
  const transactions = await listTransactions({ from: '0000-01', to: '9999-12' })
  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      accounts,
      categories: db.categories,
      transactions,
      transfers: await listTransfers({ from: '0000-01', to: '9999-12' }),
    },
    null,
    2,
  )
}
