import { useMemo, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { AppLayout } from '../../components/ui/AppLayout'
import { FinanceContext, type FinanceContextValue } from '../../finance/context'
import { DEFAULT_TIME_ZONE, lastDayOfMonth } from '../../finance/dates'
import { useFinanceParams } from '../../finance/filters'
import { FinanceHeader } from '../../finance/components/FinanceHeader'
import { FinanceModals, type ModalState } from '../../finance/components/FinanceModals'
import { FinanceTabs } from '../../finance/components/FinanceTabs'
import { useAccounts, useCategories } from '../../finance/queries'

// Shell of the Finance module: header (currency and competence), tabs, and the dialogs that
// every tab can open. The period and currency are kept in the URL.
export function FinanceLayout() {
  const { period, currencyParam, sharedSearch, update } = useFinanceParams()
  const accounts = useAccounts(lastDayOfMonth(period.to))
  const categories = useCategories()
  const [modal, setModal] = useState<ModalState>(null)

  const currencies = useMemo(
    () => [...new Set((accounts.data ?? []).map((account) => account.currency))],
    [accounts.data],
  )
  const currency =
    currencyParam && currencies.includes(currencyParam) ? currencyParam : (currencies[0] ?? 'BRL')

  const value = useMemo<FinanceContextValue | null>(() => {
    if (!accounts.data || !categories.data) return null
    return {
      period,
      currency,
      accounts: accounts.data,
      categories: categories.data,
      openTransaction: (transaction) => setModal({ type: 'transaction', transaction }),
      openTransfer: () => setModal({ type: 'transfer' }),
      openAccount: () => setModal({ type: 'account' }),
      openAdjust: (account) => setModal({ type: 'adjust', account }),
    }
  }, [accounts.data, categories.data, period, currency])

  return (
    <AppLayout>
      <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-300">
        Protótipo com dados fictícios, nada aqui é salvo.{' '}
        <Link to="/finance" className="font-medium underline">
          Voltar para Finanças
        </Link>
      </p>
      <FinanceHeader
        currencies={currencies}
        currency={currency}
        period={period}
        timeZone={DEFAULT_TIME_ZONE}
        onCurrencyChange={(next) => update({ currency: next })}
        onPeriodChange={(next) => update({ from: next.from, to: next.to })}
      />
      <FinanceTabs search={sharedSearch} />

      <div className="mt-6">
        {(accounts.isError || categories.isError) && (
          <Alert>Algo deu errado. Tente novamente.</Alert>
        )}
        {!value && !accounts.isError && !categories.isError && (
          <p className="text-sm text-slate-600 dark:text-slate-400">Carregando…</p>
        )}
        {value && (
          <FinanceContext.Provider value={value}>
            <Outlet />
            <FinanceModals
              modal={modal}
              accounts={value.accounts}
              categories={value.categories}
              currency={currency}
              competence={period.to}
              onClose={() => setModal(null)}
            />
          </FinanceContext.Provider>
        )}
      </div>
    </AppLayout>
  )
}
