import type { InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  errors?: string[]
}

// Labeled input with its own error messages, shown directly below the field.
export function FormField({ label, errors = [], id, ...inputProps }: FormFieldProps) {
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
      <input
        id={id}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={`min-h-11 w-full rounded-lg border bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:outline-none sm:text-sm dark:bg-slate-950 dark:text-slate-50 dark:placeholder:text-slate-500 ${
          hasError
            ? 'border-red-500 focus-visible:ring-red-500'
            : 'border-slate-200 focus-visible:ring-orange-500 dark:border-slate-800'
        }`}
        {...inputProps}
      />
      {errors.map((message) => (
        <p key={message} id={errorId} className="mt-1 text-xs text-red-600 dark:text-red-400">
          {message}
        </p>
      ))}
    </div>
  )
}
