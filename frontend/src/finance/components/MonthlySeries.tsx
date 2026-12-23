import { formatMoney } from '../money'
import type { DashboardCurrency } from '../types'

// Income against expense for the last three competence months, as paired bars.
export function MonthlySeries({ data }: { data: DashboardCurrency }) {
  const { currency, monthly_series: series } = data
  const max = Math.max(...series.flatMap((month) => [month.income_minor, month.expense_minor]), 1)

  return (
    <section
      aria-label="Evolução mensal"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="mb-1 text-base font-semibold">Evolução Mensal</h2>
      <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
        Receitas vs. Despesas por competência
      </p>

      <ul className="space-y-3">
        {series.map((month) => (
          <li key={month.competence} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {month.competence}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                <span className="text-emerald-600 dark:text-emerald-400">
                  +{formatMoney(month.income_minor, currency)}
                </span>{' '}
                /{' '}
                <span className="text-red-600 dark:text-red-400">
                  −{formatMoney(month.expense_minor, currency)}
                </span>
              </span>
            </div>
            <div className="space-y-1" aria-hidden="true">
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.round((month.income_minor / max) * 100)}%` }}
                />
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-red-500"
                  style={{ width: `${Math.round((month.expense_minor / max) * 100)}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
