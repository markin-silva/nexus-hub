import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { ZodType } from 'zod'

type FieldErrors<T> = Partial<Record<keyof T, string[]>>

// Form state for Zod-validated forms. Rule (docs/design-system.md): a field shows its error
// once it loses focus or after a submit attempt. Edits re-check the schema live, so an error
// clears as soon as the value is valid, and returns if it becomes invalid again.
export function useZodForm<T extends Record<string, string>>(schema: ZodType<T>, initialValues: T) {
  const [values, setValues] = useState<T>(initialValues)
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({})
  const [serverErrors, setServerErrors] = useState<FieldErrors<T>>({})

  // Derived on every render, so each edit is validated against the schema.
  const clientErrors = collectErrors(schema, values)

  function errorsFor(name: keyof T): string[] {
    const local = clientErrors[name]
    if (touched[name] && local?.length) return local
    return serverErrors[name] ?? []
  }

  // Spread onto a field: `<FormField id="..." label="..." {...form.field('email')} />`.
  function field(name: keyof T) {
    return {
      name: String(name),
      value: values[name],
      errors: errorsFor(name),
      onBlur: () => setTouched((current) => ({ ...current, [name]: true })),
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = event.target.value
        setValues((current) => ({ ...current, [name]: value }) as T)
        setServerErrors((current) => ({ ...current, [name]: undefined }))
      },
    }
  }

  // Marks every field as touched, validates, and only calls `onValid` with parsed data.
  function handleSubmit(onValid: (data: T) => Promise<void>) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      setTouched(
        Object.fromEntries(Object.keys(initialValues).map((key) => [key, true])) as Partial<
          Record<keyof T, boolean>
        >,
      )

      const parsed = schema.safeParse(values)
      if (!parsed.success) return

      await onValid(parsed.data)
    }
  }

  // For controls that are not native inputs (segmented buttons).
  function setValue<K extends keyof T>(name: K, value: T[K]) {
    setValues((current) => ({ ...current, [name]: value }))
    setServerErrors((current) => ({ ...current, [name]: undefined }))
  }

  return { field, handleSubmit, setServerErrors, setValue, values }
}

function collectErrors<T>(schema: ZodType<T>, values: unknown): FieldErrors<T> {
  const result = schema.safeParse(values)
  if (result.success) return {}
  return result.error.flatten().fieldErrors as FieldErrors<T>
}
