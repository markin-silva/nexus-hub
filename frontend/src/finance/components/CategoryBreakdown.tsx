import { formatMoney } from '../money'
import type { DashboardCurrency } from '../types'

export function CategoryBreakdown({ data }: { data: DashboardCurrency }) {
  const { currency, expense_by_category: categories, expense_minor: total } = data

  return (
    <section
      aria-label="Despesas por categoria"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Despesas por Categoria</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Competência selecionada (exclui canceladas)
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium tabular-nums text-slate-700 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
          {formatMoney(total, currency)}
        </span>
      </div>

      {categories.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Nenhuma despesa registrada neste período em {currency}.
        </p>
      ) : (
        <ul className="space-y-4">
          {categories.map((item) => {
            const percent = total > 0 ? Math.round((item.amount_minor / total) * 100) : 0
            return (
              <li key={item.category_id}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.name}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums">
                    <span className="text-xs text-slate-500 dark:text-slate-400">{percent}%</span>
                    <span className="font-semibold">
                      {formatMoney(item.amount_minor, currency)}
                    </span>
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={item.name}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <div
                    className="h-full rounded-full bg-orange-600 dark:bg-orange-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
