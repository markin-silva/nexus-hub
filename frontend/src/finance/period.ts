import { addMonths, currentMonth } from './dates'

// A period is a closed range of competence months.
export interface Period {
  from: string
  to: string
}

export interface PeriodShortcut {
  id: string
  label: string
  period: (month: string) => Period
}

export const PERIOD_SHORTCUTS: PeriodShortcut[] = [
  { id: 'this-month', label: 'Este mês', period: (m) => ({ from: m, to: m }) },
  {
    id: 'last-month',
    label: 'Mês passado',
    period: (m) => ({ from: addMonths(m, -1), to: addMonths(m, -1) }),
  },
  {
    id: 'next-month',
    label: 'Próximo mês',
    period: (m) => ({ from: addMonths(m, 1), to: addMonths(m, 1) }),
  },
  {
    id: 'this-year',
    label: 'Este ano',
    period: (m) => ({ from: `${m.slice(0, 4)}-01`, to: `${m.slice(0, 4)}-12` }),
  },
]

export function isMonth(value: string | null | undefined): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

// Reads a period from untrusted input (the URL). Falls back to the current month and keeps
// the range ordered.
export function normalizePeriod(from: string | null, to: string | null, timeZone?: string): Period {
  const fallback = currentMonth(timeZone)
  const start = isMonth(from) ? from : fallback
  const end = isMonth(to) ? to : start
  return start <= end ? { from: start, to: end } : { from: end, to: start }
}

export function activeShortcut(period: Period, timeZone?: string): string | null {
  const month = currentMonth(timeZone)
  const match = PERIOD_SHORTCUTS.find((shortcut) => {
    const candidate = shortcut.period(month)
    return candidate.from === period.from && candidate.to === period.to
  })
  return match?.id ?? null
}
