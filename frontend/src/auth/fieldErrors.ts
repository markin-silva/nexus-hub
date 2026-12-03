import type { ZodType } from 'zod'

// Maps a Zod result to one list of messages per field. Valid fields get an empty list,
// so a field that was fixed loses its error immediately.
export function fieldErrorsFor<T>(schema: ZodType<T>, values: unknown): Record<string, string[]> {
  const result = schema.safeParse(values)
  if (result.success) return {}
  return result.error.flatten().fieldErrors as Record<string, string[]>
}
