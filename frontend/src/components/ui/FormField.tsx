import type { InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  errors?: string[]
}

// Labeled input with its own error messages, shown directly below the field.
export function FormField({ label, errors = [], id, ...inputProps }: FormFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-zinc-300">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={errors.length > 0}
        aria-describedby={errors.length > 0 ? errorId : undefined}
        className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-400"
        {...inputProps}
      />
      {errors.map((message) => (
        <span key={message} id={errorId} className="mt-1 text-xs text-red-400">
          {message}
        </span>
      ))}
    </div>
  )
}
