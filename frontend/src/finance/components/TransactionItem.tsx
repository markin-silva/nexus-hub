import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react'
import { formatDate } from '../dates'
import { formatMoney } from '../money'
import type { Account, Category, Transaction, Transfer } from '../types'
import { statusKey, transactionDate } from '../transactions'
import { StatusBadge } from './StatusBadge'

const tile = 'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border'
const tileNeutral =
  'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400'
const tileIncome =
  'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400'

interface TransactionItemProps {
  transaction: Transaction
  account?: Account
  category?: Category
  onEdit: () => void
  onTogglePaid: () => void
}

export function TransactionItem({
  transaction,
  account,
  category,
  onEdit,
  onTogglePaid,
}: TransactionItemProps) {
  const isIncome = transaction.kind === 'income'
  const isCanceled = transaction.status === 'canceled'
  const Icon = isIncome ? ArrowDownLeft : ArrowUpRight
  const action = transaction.status === 'paid' ? 'Marcar como pendente' : 'Marcar como pago'

  return (
    <li
      className={`rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 ${
        isCanceled ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar ${transaction.description}`}
          className="flex min-h-11 min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none"
        >
          <span className={`${tile} ${isIncome ? tileIncome : tileNeutral}`}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span
              className={`block truncate text-sm font-semibold ${isCanceled ? 'line-through' : ''}`}
            >
              {transaction.description}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
              {category?.name ?? 'Categoria'} • {account?.name ?? 'Conta'} •{' '}
              <span className="tabular-nums">{formatDate(transactionDate(transaction))}</span>
            </span>
          </span>
        </button>

        <div className="flex shrink-0 flex-col items-end">
          <p
            className={`text-sm font-semibold tabular-nums ${
              isIncome ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`}
          >
            {isIncome ? '+' : '−'}
            {formatMoney(transaction.amount_minor, transaction.currency)}
          </p>
          {isCanceled ? (
            <StatusBadge transaction={transaction} />
          ) : (
            <button
              type="button"
              onClick={onTogglePaid}
              title={action}
              aria-label={`${action}: ${transaction.description}`}
              data-status={statusKey(transaction)}
              className="inline-flex min-h-11 items-center rounded-lg focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none"
            >
              <StatusBadge transaction={transaction} />
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

interface TransferItemProps {
  transfer: Transfer
  accounts: Account[]
}

export function TransferItem({ transfer, accounts }: TransferItemProps) {
  const name = (id: number) => accounts.find((account) => account.id === id)?.name ?? 'Conta'

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`${tile} mt-0 ${tileNeutral}`}>
          <Repeat className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {transfer.description || 'Transferência entre contas'}
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {name(transfer.from_account_id)} → {name(transfer.to_account_id)} •{' '}
            <span className="tabular-nums">{formatDate(transfer.occurred_on)}</span>
          </p>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
          {formatMoney(transfer.amount_minor, transfer.currency)}
        </p>
        <span className="inline-block rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
          Transferência
        </span>
      </div>
    </li>
  )
}
