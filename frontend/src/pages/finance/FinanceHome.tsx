import { FlaskConical, Landmark } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { AppLayout } from '../../components/ui/AppLayout'
import { AccountsCard } from '../../finance/accounts/AccountsCard'

const TABS = [
  { to: '/finance', label: 'Contas', icon: Landmark },
  { to: '/finance/beta', label: 'Beta', icon: FlaskConical },
]

// Finance module, real data. It grows as the backend steps land; the full mocked prototype
// stays reachable in the Beta tab (/finance/beta).
export function FinanceHome() {
  return (
    <AppLayout>
      <h1 className="text-xl font-semibold tracking-tight">Finanças</h1>
      <nav
        aria-label="Finanças"
        className="mt-5 mb-6 inline-flex min-w-full gap-1.5 border-b border-slate-200 pb-3 sm:min-w-0 dark:border-slate-800"
      >
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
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
      <AccountsCard />
    </AppLayout>
  )
}
