import { AppLayout } from '../components/ui/AppLayout'
import { useSession } from '../auth/useSession'

export function HomePage() {
  const session = useSession()

  return (
    <AppLayout>
      <h1 className="mb-2 text-xl font-semibold tracking-tight">Início</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Logado como {session.data?.email}
      </p>
    </AppLayout>
  )
}
