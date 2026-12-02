import { useEffect, useState } from 'react'

type Status = 'checking' | 'online' | 'unavailable'

// Discreet API status pill. Calls the health endpoint through the same-origin proxy.
export function HealthIndicator() {
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((body: { status: string }) =>
        setStatus(body.status === 'ok' ? 'online' : 'unavailable'),
      )
      .catch(() => setStatus('unavailable'))
  }, [])

  const dot =
    status === 'online'
      ? 'bg-emerald-500'
      : status === 'unavailable'
        ? 'bg-red-500'
        : 'bg-slate-400'

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      <span>
        API: {status === 'checking' && 'verificando…'}
        {status === 'online' && 'online'}
        {status === 'unavailable' && 'indisponível'}
      </span>
    </div>
  )
}
