import { Plus, Repeat } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { AccountsCard } from '../../finance/components/AccountsCard'
import { CategoryBreakdown } from '../../finance/components/CategoryBreakdown'
import { MonthlySeries } from '../../finance/components/MonthlySeries'
import { OverviewKpis } from '../../finance/components/OverviewKpis'
import { useFinance } from '../../finance/context'
import { useFinanceParams } from '../../finance/filters'
import { useDashboard } from '../../finance/queries'

const pill =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium'

export function OverviewPage() {
  const { period, currency, accounts, openTransaction, openTransfer, openAccount, openAdjust } =
    useFinance()
  const { sharedSearch } = useFinanceParams()
  const navigate = useNavigate()
  const dashboard = useDashboard(period)

  const data = dashboard.data?.currencies.find((block) => block.currency === currency)
  const currencyAccounts = accounts.filter((account) => account.currency === currency)

  function showOverdue() {
    const search = new URLSearchParams(sharedSearch)
    search.set('status', 'overdue')
    navigate({ pathname: '/finance/transactions', search: search.toString() })
  }

  return (
    <section aria-label="Visão Geral" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <>
              <span
                className={`${pill} border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300`}
              >
                <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
                <span className="tabular-nums">{data.pending_count}</span>{' '}
                {data.pending_count === 1 ? 'pendente' : 'pendentes'}
              </span>
              {data.overdue_count > 0 && (
                <button
                  type="button"
                  onClick={showOverdue}
                  className={`${pill} border-red-200 bg-red-50 text-red-700 hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20`}
                >
                  <span className="size-2 rounded-full bg-red-500" aria-hidden="true" />
                  <span className="tabular-nums">{data.overdue_count}</span>{' '}
                  {data.overdue_count === 1 ? 'vencido' : 'vencidos'}
                </button>
              )}
            </>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button
            variant="secondary"
            fullWidth={false}
            onClick={openTransfer}
            className="flex-1 sm:flex-initial"
          >
            <Repeat className="size-4" aria-hidden="true" />
            Transferir
          </Button>
          <Button
            fullWidth={false}
            onClick={() => openTransaction()}
            className="flex-1 sm:flex-initial"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo Lançamento
          </Button>
        </div>
      </div>

      {dashboard.isError && <Alert>Algo deu errado. Tente novamente.</Alert>}
      {dashboard.isPending && (
        <p className="text-sm text-slate-600 dark:text-slate-400">Carregando…</p>
      )}

      {data && <OverviewKpis data={data} singleMonth={period.from === period.to} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AccountsCard
            accounts={currencyAccounts}
            currency={currency}
            onNewAccount={openAccount}
            onAdjust={openAdjust}
          />
        </div>
        {data && (
          <div className="space-y-4 lg:col-span-5">
            <CategoryBreakdown data={data} />
            <MonthlySeries data={data} />
          </div>
        )}
      </div>
    </section>
  )
}
