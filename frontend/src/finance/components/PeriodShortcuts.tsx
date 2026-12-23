import { currentMonth } from '../dates'
import { PERIOD_SHORTCUTS, activeShortcut, isMonth, type Period } from '../period'

interface PeriodShortcutsProps {
  period: Period
  onChange: (period: Period) => void
}

const chip =
  'inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none'
const chipIdle =
  'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900'
const chipActive =
  'border-orange-600 bg-orange-50 text-orange-700 dark:border-orange-500 dark:bg-orange-950/40 dark:text-orange-300'
const monthInput =
  'min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-900 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50'

// Quick periods and an open "De" / "Até" range, for the transactions tab. The month stepper in
// the module header handles the everyday case.
export function PeriodShortcuts({ period, onChange }: PeriodShortcutsProps) {
  const active = activeShortcut(period)

  return (
    <section aria-label="Período" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {PERIOD_SHORTCUTS.map((shortcut) => (
          <button
            key={shortcut.id}
            type="button"
            aria-pressed={active === shortcut.id}
            onClick={() => onChange(shortcut.period(currentMonth()))}
            className={`${chip} ${active === shortcut.id ? chipActive : chipIdle}`}
          >
            {shortcut.label}
          </button>
        ))}
      </div>
      <details className="group">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-orange-600 hover:underline dark:text-orange-400">
          Intervalo personalizado
        </summary>
        <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
            <span className="mb-1.5 block">De</span>
            <input
              type="month"
              className={monthInput}
              value={period.from}
              onChange={(event) => {
                const from = event.target.value
                if (isMonth(from)) onChange({ from, to: from > period.to ? from : period.to })
              }}
            />
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
            <span className="mb-1.5 block">Até</span>
            <input
              type="month"
              className={monthInput}
              value={period.to}
              onChange={(event) => {
                const to = event.target.value
                if (isMonth(to)) onChange({ from: to < period.from ? to : period.from, to })
              }}
            />
          </label>
        </div>
      </details>
    </section>
  )
}
