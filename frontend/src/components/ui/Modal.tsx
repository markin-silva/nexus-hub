import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  // `md` for short forms, `lg` for the transaction form.
  size?: 'md' | 'lg'
}

// Dialog over a dimmed backdrop: a bottom sheet on phones, a centered card from `sm`.
// Closes on Escape, on a click outside the panel and with the close button. Render it
// conditionally, so its form starts fresh each time it opens.
export function Modal({ title, onClose, children, size = 'lg' }: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  const restoreFocus = useRef<{ target: HTMLElement | null; timer?: number }>({ target: null })

  useEffect(() => {
    // Focus goes back to the opener on close. It is deferred and cancelled when the effect
    // re-runs (React StrictMode), so the first field is not blurred, and shown as touched,
    // just by opening the dialog.
    const restore = restoreFocus.current
    window.clearTimeout(restore.timer)
    restore.target ??= document.activeElement as HTMLElement | null
    panelRef.current
      ?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close])')
      ?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      restore.timer = window.setTimeout(() => restore.target?.focus(), 0)
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/70 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900 ${
          size === 'lg' ? 'sm:max-w-lg' : 'sm:max-w-md'
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
