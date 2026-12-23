import { Plus, Repeat } from 'lucide-react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { ExportMenu } from '../../finance/components/ExportMenu'
import { PeriodShortcuts } from '../../finance/components/PeriodShortcuts'
import { TransactionFilters } from '../../finance/components/TransactionFilters'
import { TransactionItem, TransferItem } from '../../finance/components/TransactionItem'
import { useFinance } from '../../finance/context'
import { useFinanceParams, useListFilters } from '../../finance/filters'
import { transactionDate } from '../../finance/transactions'
import { useTogglePaid, useTransactions, useTransfers } from '../../finance/queries'
import type { Transaction, Transfer } from '../../finance/types'

type Item =
  | { type: 'transaction'; date: string; id: number; data: Transaction }
  | { type: 'transfer'; date: string; id: number; data: Transfer }

export function TransactionsPage() {
  const { period, currency, accounts, categories, openTransaction, openTransfer } = useFinance()
  const { update: updatePeriod } = useFinanceParams()
  const { filters, update } = useListFilters()
  const togglePaid = useTogglePaid()

  const range = { from: period.from, to: period.to, currency }
  const transactions = useTransactions({
    ...range,
    account_id: filters.account_id,
    category_id: filters.category_id,
    kind: filters.kind === 'transfer' ? undefined : filters.kind,
    status: filters.status,
    q: filters.q,
  })
  const transfers = useTransfers(range)

  // Transfers have no status or category, so those filters leave them out.
  const query = filters.q?.trim().toLowerCase()
  const showTransfers =
    (!filters.kind || filters.kind === 'transfer') && !filters.status && !filters.category_id

  const items: Item[] = [
    ...(filters.kind === 'transfer' ? [] : (transactions.data ?? [])).map((data): Item => ({
      type: 'transaction',
      date: transactionDate(data),
      id: data.id,
      data,
    })),
    ...(showTransfers ? (transfers.data ?? []) : [])
      .filter(
        (transfer) =>
          !filters.account_id ||
          transfer.from_account_id === filters.account_id ||
          transfer.to_account_id === filters.account_id,
      )
      .filter(
        (transfer) =>
          !query ||
          (transfer.description || 'Transferência entre contas').toLowerCase().includes(query),
      )
      .map((data): Item => ({ type: 'transfer', date: data.occurred_on, id: data.id, data })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

  const loading = transactions.isPending || transfers.isPending

  return (
    <section aria-label="Lançamentos" className="space-y-4">
      <PeriodShortcuts
        period={period}
        onChange={(next) => updatePeriod({ from: next.from, to: next.to })}
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <ExportMenu />
        <Button variant="secondary" fullWidth={false} onClick={openTransfer}>
          <Repeat className="size-4" aria-hidden="true" />
          Transferência
        </Button>
        <Button fullWidth={false} onClick={() => openTransaction()}>
          <Plus className="size-4" aria-hidden="true" />
          Novo Lançamento
        </Button>
      </div>

      <TransactionFilters
        values={filters}
        accounts={accounts}
        categories={categories}
        onChange={update}
      />

      {(transactions.isError || transfers.isError || togglePaid.isError) && (
        <Alert>Algo deu errado. Tente novamente.</Alert>
      )}
      {loading && <p className="text-sm text-slate-600 dark:text-slate-400">Carregando…</p>}

      {!loading && items.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Nenhum lançamento encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ajuste os filtros ou adicione um novo lançamento neste período.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-2.5">
          {items.map((item) =>
            item.type === 'transfer' ? (
              <TransferItem key={`transfer-${item.id}`} transfer={item.data} accounts={accounts} />
            ) : (
              <TransactionItem
                key={`transaction-${item.id}`}
                transaction={item.data}
                account={accounts.find((account) => account.id === item.data.account_id)}
                category={categories.find((category) => category.id === item.data.category_id)}
                onEdit={() => openTransaction(item.data)}
                onTogglePaid={() => togglePaid.mutate(item.data)}
              />
            ),
          )}
        </ul>
      )}
    </section>
  )
}
