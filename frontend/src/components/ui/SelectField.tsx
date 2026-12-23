import type { SelectHTMLAttributes } from 'react'

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  errors?: string[]
}

const fieldClass =
  'min-h-11 w-full rounded-lg border bg-slate-50 px-3 text-base text-slate-900 focus-visible:ring-2 focus-visible:outline-none sm:text-sm dark:bg-slate-950 dark:text-slate-50'

// Labeled native select with the same look and error slot as `FormField`.
export function SelectField({
  label,
  errors = [],
  id,
  children,
  ...selectProps
}: SelectFieldProps) {
  const errorId = `${id}-error`
  const hasError = errors.length > 0

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <select
        id={id}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={`${fieldClass} ${
          hasError
            ? 'border-red-500 focus-visible:ring-red-500'
            : 'border-slate-200 focus-visible:ring-orange-500 dark:border-slate-800'
        }`}
        {...selectProps}
      >
        {children}
      </select>
      {errors.map((message) => (
        <p key={message} id={errorId} className="mt-1 text-xs text-red-600 dark:text-red-400">
          {message}
        </p>
      ))}
    </div>
  )
}
