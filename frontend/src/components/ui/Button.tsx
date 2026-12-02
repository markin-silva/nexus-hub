import type { ButtonHTMLAttributes } from 'react'

// Primary action. While `loading`, it is disabled and shows the not-allowed cursor.
export function Button({
  loading = false,
  className = '',
  children,
  disabled,
  ...buttonProps
}: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      disabled={disabled || loading}
      className={`rounded-lg bg-zinc-100 px-3 py-2 font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...buttonProps}
    >
      {loading ? 'Please wait…' : children}
    </button>
  )
}
