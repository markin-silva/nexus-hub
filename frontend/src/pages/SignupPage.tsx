import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { signup } from '../api/session'
import { signupSchema } from '../auth/schemas'
import { SESSION_QUERY_KEY, useSession } from '../auth/useSession'
import { AuthSwitchLink } from '../components/auth/AuthSwitchLink'
import { Alert } from '../components/ui/Alert'
import { AuthLayout } from '../components/ui/AuthLayout'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { useToast } from '../toast/useToast'

export function SignupPage() {
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session.data) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const parsed = signupSchema.safeParse({ email, password, passwordConfirmation })
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>)
      return
    }
    setFieldErrors({})
    setSubmitting(true)

    try {
      // Signup logs the user in on the server, so the session is ready on success.
      const user = await signup({
        email: parsed.data.email,
        password: parsed.data.password,
        password_confirmation: parsed.data.passwordConfirmation,
      })
      queryClient.setQueryData(SESSION_QUERY_KEY, user)
      toast.show('Conta criada com sucesso!')
      navigate('/', { replace: true })
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.errors).length > 0) {
        setFieldErrors(caught.errors)
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Preencha os dados abaixo para começar"
      footer={
        <AuthSwitchLink to="/login" prompt="Já tem uma conta?">
          Entrar
        </AuthSwitchLink>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}

        <FormField
          id="signup-email"
          name="email"
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          errors={fieldErrors.email}
        />
        <FormField
          id="signup-password"
          name="password"
          label="Senha"
          type="password"
          placeholder="Mínimo de 8 caracteres"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          errors={fieldErrors.password}
        />
        <FormField
          id="signup-password-confirmation"
          name="passwordConfirmation"
          label="Confirmar senha"
          type="password"
          placeholder="Repita sua senha"
          autoComplete="new-password"
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
          errors={fieldErrors.passwordConfirmation}
        />

        <Button type="submit" isLoading={submitting}>
          Criar conta
        </Button>
      </form>
    </AuthLayout>
  )
}
