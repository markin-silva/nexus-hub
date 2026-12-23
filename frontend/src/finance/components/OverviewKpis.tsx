import { formatMoney } from '../money'
import type { DashboardCurrency } from '../types'

const POSITIVE = 'text-emerald-600 dark:text-emerald-400'
const NEGATIVE = 'text-red-600 dark:text-red-400'

export function OverviewKpis({
  data,
  singleMonth,
}: {
  data: DashboardCurrency
  singleMonth: boolean
}) {
  const scope = singleMonth ? 'do Mês' : 'do Período'
  const { currency } = data
  const kpis = [
    {
      label: 'Saldo Atual',
      value: formatMoney(data.balance_minor, currency),
      sub: 'Contas e caixinhas',
    },
    {
      label: 'Saldo Projetado',
      value: formatMoney(data.projected_balance_minor, currency),
      sub: 'Previsto no fechamento',
    },
    {
      label: `Receitas ${scope}`,
      value: formatMoney(data.income_minor, currency),
      sub: 'Pagas e pendentes',
      color: POSITIVE,
    },
    {
      label: `Despesas ${scope}`,
      value: formatMoney(data.expense_minor, currency),
      sub: 'Pagas e pendentes',
      color: NEGATIVE,
    },
    {
      label: 'Resultado',
      value: `${data.result_minor >= 0 ? '+' : ''}${formatMoney(data.result_minor, currency)}`,
      sub: 'Receitas − Despesas',
      color: data.result_minor >= 0 ? POSITIVE : NEGATIVE,
    },
  ]

  return (
    <section
      aria-label="Indicadores"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
          <p
            className={`mt-1.5 text-lg font-semibold tracking-tight tabular-nums sm:text-xl ${kpi.color ?? ''}`}
          >
            {kpi.value}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.sub}</p>
        </div>
      ))}
    </section>
  )
}
