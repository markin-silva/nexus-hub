import type { ReactNode } from 'react'
import { Box } from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
  bottomSlot?: ReactNode
}

// Shared shell of the public screens: top bar, one centered card, and an optional
// bottom slot (used for the API status on login).
export function AuthLayout({ title, subtitle, children, footer, bottomSlot }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col justify-between gap-6 px-4 py-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-sm py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-500">
              <Box className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
          </div>

          {children}

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</p>
        </div>
      </main>

      {bottomSlot && (
        <div className="mx-auto flex w-full max-w-sm justify-center">{bottomSlot}</div>
      )}
    </div>
  )
}
