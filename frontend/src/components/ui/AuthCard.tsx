import type { ReactNode } from 'react'

// Centered container for the auth screens: one card on the app background.
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl shadow-black/40">
        <h1 className="mb-6 text-lg font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  )
}
