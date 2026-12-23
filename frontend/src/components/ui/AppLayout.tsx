import { useQueryClient } from '@tanstack/react-query'
import { House, LogOut, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { logout } from '../../api/session'
import { SESSION_QUERY_KEY, useSession } from '../../auth/useSession'
import { BrandLogo } from './BrandLogo'
import { Button } from './Button'
import { ThemeToggle } from './ThemeToggle'

// One entry per module. Business modules are added here as they ship.
const MODULES = [
  { to: '/', label: 'Início', icon: House, end: true },
  { to: '/finance', label: 'Finanças', icon: Wallet, end: false },
]

const topLink = 'rounded-lg px-3 py-2 text-sm font-medium transition-colors'

// Shell of the logged-in screens: sticky top bar with brand, module navigation, e-mail, theme
// and logout; a bottom tab bar replaces the module navigation on phones.
export function AppLayout({ children }: { children: ReactNode }) {
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function handleLogout() {
    await logout()
    queryClient.setQueryData(SESSION_QUERY_KEY, null)
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:h-16 md:px-8">
          <div className="flex items-center gap-6">
            <BrandLogo />
            <nav aria-label="Módulos" className="hidden items-center gap-1 md:flex">
              {MODULES.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `${topLink} ${
                      isActive
                        ? 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-1 hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
              {session.data?.email}
            </span>
            <ThemeToggle />
            <Button variant="secondary" fullWidth={false} onClick={handleLogout} aria-label="Sair">
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:px-8 md:py-8 md:pb-12">
        {children}
      </main>

      <nav
        aria-label="Módulos (celular)"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-slate-200 bg-white px-2 md:hidden dark:border-slate-800 dark:bg-slate-900"
      >
        {MODULES.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-h-11 min-w-14 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                isActive
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
