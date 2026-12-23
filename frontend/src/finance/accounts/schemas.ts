import { z } from 'zod'

export { makeAccountSchema as makeCreateAccountSchema } from '../schemas'

// The edit form has no currency or opening balance: they are fixed at creation.
export function makeEditAccountSchema() {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: 'Informe o nome da conta' })
      .max(80, { message: 'Use no máximo 80 caracteres' }),
    kind: z.enum(['checking', 'pocket']),
  })
}
