import { z } from 'zod'

// Client-side rules for the auth forms. The server still has the final say (RFC 9457 errors).
export const loginSchema = z.object({
  email: z.email({ message: 'Informe um e-mail válido' }),
  password: z.string().min(1, { message: 'Informe sua senha' }),
})

export const signupSchema = z
  .object({
    email: z.email({ message: 'Informe um e-mail válido' }),
    password: z.string().min(8, { message: 'A senha deve ter no mínimo 8 caracteres' }),
    passwordConfirmation: z.string().min(1, { message: 'Confirme sua senha' }),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: 'As senhas não coincidem',
    path: ['passwordConfirmation'],
  })

export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
