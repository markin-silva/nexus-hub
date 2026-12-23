import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, monthLabel, monthsInRange, shortMonthLabel } from '../dates'
import { currencySymbol } from '../money'
import type { Period } from '../period'

interface FinanceHeaderProps {
  currencies: string[]
  currency: string
  period: Period
  timeZone: string
  onCurrencyChange: (currency: string) => void
  onPeriodChange: (period: Period) => void
}

const step =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:text-slate-400 dark:hover:bg-slate-800/60'

function periodLabel(period: Period): string {
  if (period.from === period.to) {
    const label = monthLabel(period.from)
    return label.charAt(0).toUpperCase() + label.slice(1)
  }
  return `${shortMonthLabel(period.from)} – ${shortMonthLabel(period.to)}`
}

// Title, currency switch and competence stepper shared by every finance tab. A range steps by
// its own length, so "Este ano" moves a year at a time.
export function FinanceHeader({
  currencies,
  currency,
  period,
  timeZone,
  onCurrencyChange,
  onPeriodChange,
}: FinanceHeaderProps) {
  const span = monthsInRange(period.from, period.to)

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Finanças</h1>
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {timeZone}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Controle pessoal por competência e moeda
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Moeda"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          {currencies.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === currency}
              onClick={() => onCurrencyChange(code)}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none ${
                code === currency
                  ? 'bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-50'
              }`}
            >
              {code} ({currencySymbol(code)})
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            aria-label="Mês anterior"
            className={step}
            onClick={() =>
              onPeriodChange({
                from: addMonths(period.from, -span),
                to: addMonths(period.to, -span),
              })
            }
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-[132px] px-3 text-center text-sm font-semibold tabular-nums"
          >
            {periodLabel(period)}
          </span>
          <button
            type="button"
            aria-label="Mês seguinte"
            className={step}
            onClick={() =>
              onPeriodChange({ from: addMonths(period.from, span), to: addMonths(period.to, span) })
            }
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
