import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { logout } from '../api/session'
import { LogOut } from 'lucide-react'
import { SESSION_QUERY_KEY, useSession } from '../auth/useSession'
import { Button } from '../components/ui/Button'
import { ThemeToggle } from '../components/ui/ThemeToggle'

export function HomePage() {
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function handleLogout() {
    await logout()
    queryClient.setQueryData(SESSION_QUERY_KEY, null)
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex min-h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <span className="font-semibold tracking-tight">core-hub</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="secondary" onClick={handleLogout} className="gap-2">
              <LogOut className="size-4" aria-hidden="true" />
              Sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-2 text-xl font-semibold tracking-tight">Início</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Logado como {session.data?.email}
        </p>
      </main>
    </div>
  )
}
