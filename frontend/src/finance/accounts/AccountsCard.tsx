import { Landmark, PiggyBank, Plus } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { IconButton } from '../../components/ui/IconButton'
import { Modal } from '../../components/ui/Modal'
import { formatMoney } from '../money'
import type { Account } from '../types'
import { AccountForm } from './AccountForm'
import { ArchiveAccountDialog } from './ArchiveAccountDialog'
import { useAccounts } from './queries'

type ModalState = { type: 'create' } | { type: 'edit' | 'archive'; account: Account } | null

// Accounts and pockets of the user, loaded from the API: create, edit and archive.
// Amounts stay in each account's own currency and are never added together (ADR-0016).
export function AccountsCard() {
  const accounts = useAccounts()
  const [modal, setModal] = useState<ModalState>(null)
  const close = () => setModal(null)

  return (
    <section
      aria-label="Contas e caixinhas"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Contas & Caixinhas</h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Saldo atual e saldo projetado até o fim do mês
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ type: 'create' })}
          className={buttonClassName({
            fullWidth: false,
            className: 'shrink-0 gap-1.5 whitespace-nowrap px-3.5 sm:min-h-9',
          })}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova conta
        </button>
      </div>

      {accounts.isError && <Alert>Algo deu errado. Tente novamente.</Alert>}
      {accounts.isPending && (
        <p className="text-sm text-slate-600 dark:text-slate-400">Carregando…</p>
      )}
      {accounts.data?.length === 0 && (
        <p className="py-4 text-center text-sm text-slate-600 dark:text-slate-400">
          Nenhuma conta cadastrada.
        </p>
      )}

      {accounts.data && accounts.data.length > 0 && (
        <ul className="space-y-3">
          {accounts.data.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              onEdit={() => setModal({ type: 'edit', account })}
              onArchive={() => setModal({ type: 'archive', account })}
            />
          ))}
        </ul>
      )}

      {modal?.type === 'create' && (
        <Modal title="Nova Conta ou Caixinha" size="md" onClose={close}>
          <AccountForm onDone={close} />
        </Modal>
      )}
      {modal?.type === 'edit' && (
        <Modal title="Editar Conta" size="md" onClose={close}>
          <AccountForm account={modal.account} onDone={close} />
        </Modal>
      )}
      {modal?.type === 'archive' && (
        <Modal title="Arquivar Conta" size="md" onClose={close}>
          <ArchiveAccountDialog account={modal.account} onDone={close} />
        </Modal>
      )}
    </section>
  )
}

function AccountRow({
  account,
  onEdit,
  onArchive,
}: {
  account: Account
  onEdit: () => void
  onArchive: () => void
}) {
  const isPocket = account.kind === 'pocket'
  const Icon = isPocket ? PiggyBank : Landmark
  const label = isPocket ? 'caixinha' : 'conta'

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg border ${
            isPocket
              ? 'border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-400'
              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
          }`}
        >
          <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold">{account.name}</p>
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                isPocket
                  ? 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-400'
                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {isPocket ? 'Caixinha' : 'Conta'} · {account.currency}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums dark:text-slate-400">
            Projetado: {formatMoney(account.projected_balance_minor, account.currency)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-3 sm:justify-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-600 dark:text-slate-400">Saldo atual</p>
          <p className="text-sm font-semibold tabular-nums">
            {formatMoney(account.balance_minor, account.currency)}
          </p>
        </div>
        {/* Fixed width, so the balances line up from row to row. */}
        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:w-[120px]">
          <IconButton
            variant="edit"
            aria-label={`Editar ${label} ${account.name}`}
            title="Editar"
            onClick={onEdit}
          />
          <IconButton
            variant="archive"
            aria-label={`Arquivar ${label} ${account.name}`}
            title="Arquivar"
            onClick={onArchive}
          />
        </div>
      </div>
    </li>
  )
}
