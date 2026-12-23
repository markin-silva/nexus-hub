import {
  Archive,
  ArchiveRestore,
  Pencil,
  SlidersHorizontal,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

export type IconButtonVariant = 'adjust' | 'edit' | 'archive' | 'restore' | 'danger'

// One variant per meaning, so the same action looks the same on every screen.
// Class strings are written out in full so Tailwind can see them.
const VARIANTS: Record<IconButtonVariant, { icon: LucideIcon; className: string }> = {
  adjust: {
    icon: SlidersHorizontal,
    className:
      'border-orange-200 bg-orange-50 text-orange-700 hover:border-orange-300 hover:bg-orange-100 focus-visible:ring-orange-500 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-400 dark:hover:bg-orange-500/20',
  },
  edit: {
    icon: Pencil,
    className:
      'border-sky-200 bg-sky-50 text-sky-700 hover:border-sky-300 hover:bg-sky-100 focus-visible:ring-sky-500 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-400 dark:hover:bg-sky-500/20',
  },
  archive: {
    icon: Archive,
    className:
      'border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100 focus-visible:ring-amber-500 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20',
  },
  restore: {
    icon: ArchiveRestore,
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100 focus-visible:ring-emerald-500 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20',
  },
  danger: {
    icon: Trash2,
    className:
      'border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 focus-visible:ring-red-500 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20',
  },
}

type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'title' | 'children'
> & {
  variant: IconButtonVariant
  // No visible text, so both are required: `aria-label` names the target ("Editar conta
  // Nubank"), `title` is the short tooltip ("Editar").
  'aria-label': string
  title: string
}

export function IconButton({ variant, className = '', ...buttonProps }: IconButtonProps) {
  const { icon: Icon, className: colors } = VARIANTS[variant]

  return (
    <button
      type="button"
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg border shadow-none transition-colors focus-visible:ring-2 focus-visible:outline-none sm:size-9 ${colors} ${className}`.trim()}
      {...buttonProps}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
    </button>
  )
}
