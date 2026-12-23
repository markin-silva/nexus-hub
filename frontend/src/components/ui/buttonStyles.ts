const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-slate-950'

const variants = {
  primary:
    'bg-orange-600 text-white hover:bg-orange-700 dark:bg-orange-500 dark:text-slate-950 dark:hover:bg-orange-400',
  // Softer orange for a secondary call to action next to (or instead of) a solid one.
  soft: 'border border-orange-200 bg-orange-50 text-orange-700 hover:border-orange-300 hover:bg-orange-100 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-400 dark:hover:bg-orange-500/20',
  secondary:
    'border border-slate-200 bg-transparent text-slate-900 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-50 dark:hover:bg-slate-900',
}

export interface ButtonStyle {
  variant?: keyof typeof variants
  // Full width is the default (forms). Pass `false` for inline actions.
  fullWidth?: boolean
  className?: string
}

// Class list of `Button`; any element that should look like a button can reuse it.
export function buttonClassName({
  variant = 'primary',
  fullWidth = true,
  className = '',
}: ButtonStyle = {}) {
  return `${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()
}
