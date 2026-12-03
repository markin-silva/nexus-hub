import type { ReactNode } from 'react'
import { Hexagon } from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

// Shared shell of the public screens: top bar and one centered card.
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col px-4 py-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950">
              <Hexagon className="size-6" strokeWidth={2.25} aria-hidden="true" />
            </div>
            <p className="mt-2.5 mb-2 text-xs font-bold tracking-widest uppercase text-orange-600 dark:text-orange-500">
              Nexus Hub
            </p>
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
          </div>

          {children}

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</p>
        </div>
      </main>
    </div>
  )
}
