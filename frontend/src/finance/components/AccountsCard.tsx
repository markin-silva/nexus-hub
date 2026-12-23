import { Landmark, PiggyBank, Plus } from 'lucide-react'
import { formatMoney } from '../money'
import type { Account } from '../types'

interface AccountsCardProps {
  accounts: Account[]
  currency: string
  onNewAccount: () => void
  onAdjust: (account: Account) => void
}

export function AccountsCard({ accounts, currency, onNewAccount, onAdjust }: AccountsCardProps) {
  return (
    <section
      aria-label="Contas e caixinhas"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Contas & Caixinhas</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Saldo atual e saldo projetado até o fim do período
          </p>
        </div>
        <button
          type="button"
          onClick={onNewAccount}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/60"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Nova Conta
        </button>
      </div>

      {accounts.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500">
          Nenhuma conta cadastrada em {currency}.
        </p>
      ) : (
        <ul className="space-y-3">
          {accounts.map((account) => {
            const isPocket = account.kind === 'pocket'
            const Icon = isPocket ? PiggyBank : Landmark
            return (
              <li
                key={account.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg border ${
                      isPocket
                        ? 'border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{account.name}</p>
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {isPocket ? 'Caixinha' : 'Conta'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      Projetado:{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {formatMoney(account.projected_balance_minor, account.currency)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
                  <div className="sm:text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Saldo atual</p>
                    <p className="text-base font-semibold tabular-nums">
                      {formatMoney(account.balance_minor, account.currency)}
                    </p>
                  </div>
                  {isPocket && (
                    <button
                      type="button"
                      onClick={() => onAdjust(account)}
                      aria-label={`Ajustar valor de ${account.name}`}
                      className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60"
                    >
                      Ajustar valor
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
