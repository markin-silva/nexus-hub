import { ArrowLeftRight, LayoutDashboard } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const TABS = [
  { to: '/finance', label: 'Visão Geral', icon: LayoutDashboard, end: true },
  { to: '/finance/transactions', label: 'Lançamentos', icon: ArrowLeftRight, end: false },
]

// Sub-navigation of the module. `search` carries the period and currency to the other tab.
export function FinanceTabs({ search }: { search: string }) {
  return (
    <div className="-mx-4 mt-5 overflow-x-auto px-4">
      <nav
        aria-label="Finanças"
        className="inline-flex min-w-full gap-1.5 border-b border-slate-200 pb-3 sm:min-w-0 dark:border-slate-800"
      >
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={{ pathname: to, search }}
            end={end}
            className={({ isActive }) =>
              `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none ${
                isActive
                  ? 'bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`
            }
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
