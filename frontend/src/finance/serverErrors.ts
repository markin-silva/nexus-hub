import { ApiError } from '../api/client'

// Server field names differ from form field names where the form types an amount as text.
const FIELD_ALIASES: Record<string, string> = {
  amount_minor: 'amount',
  opening_balance_minor: 'opening_balance',
}

// Splits an API failure into field errors (shown inline) and a global message (shown in `Alert`).
export function splitApiError(error: unknown): {
  fields: Record<string, string[]>
  message: string | null
} {
  if (!(error instanceof ApiError))
    return { fields: {}, message: 'Algo deu errado. Tente novamente.' }

  const fields: Record<string, string[]> = {}
  for (const [key, messages] of Object.entries(error.errors)) {
    fields[FIELD_ALIASES[key] ?? key] = messages
  }

  return { fields, message: Object.keys(fields).length > 0 ? null : error.message }
}
