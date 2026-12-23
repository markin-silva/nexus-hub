import { Download, FileCode, FileSpreadsheet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '../../toast/useToast'
import * as api from '../api'

function download(filename: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// Export in open formats (ADR-0007): CSV for transactions and the full dataset as JSON.
export function ExportMenu() {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    function close(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') setOpen(false)
      } else if (!container.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  async function run(kind: 'csv' | 'json') {
    setOpen(false)
    if (kind === 'csv') {
      download('lancamentos.csv', 'text/csv', await api.exportCsv())
      toast.show('Lançamentos exportados em CSV.')
    } else {
      download('financas.json', 'application/json', await api.exportJson())
      toast.show('Dados de Finanças exportados em JSON.')
    }
  }

  const item =
    'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800/60'

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60"
      >
        <Download className="size-4" aria-hidden="true" />
        Exportar
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <button type="button" role="menuitem" className={item} onClick={() => run('csv')}>
            <FileSpreadsheet className="size-4 text-slate-500" aria-hidden="true" />
            Lançamentos (CSV)
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run('json')}>
            <FileCode className="size-4 text-slate-500" aria-hidden="true" />
            Todos os dados (JSON)
          </button>
        </div>
      )}
    </div>
  )
}
