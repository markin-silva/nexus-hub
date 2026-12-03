import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { login } from '../api/session'
import { loginSchema } from '../auth/schemas'
import { fieldErrorsFor } from '../auth/fieldErrors'
import { SESSION_QUERY_KEY, useSession } from '../auth/useSession'
import { AuthSwitchLink } from '../components/auth/AuthSwitchLink'
import { Alert } from '../components/ui/Alert'
import { AuthLayout } from '../components/ui/AuthLayout'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'

export function LoginPage() {
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  if (session.data) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  // After the first submit, every edit re-checks the form, so a fixed field clears at once.
  function revalidate(next: { email: string; password: string }) {
    if (submitted) setFieldErrors(fieldErrorsFor(loginSchema, next))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    setSubmitted(true)
    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFor(loginSchema, { email, password }))
      return
    }
    setFieldErrors({})
    setSubmitting(true)

    try {
      const user = await login(parsed.data)
      queryClient.setQueryData(SESSION_QUERY_KEY, user)
      const from = (location.state as { from?: string } | null)?.from ?? '/'
      navigate(from, { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Acesse sua conta"
      subtitle="Insira suas credenciais para entrar no painel"
      footer={
        <AuthSwitchLink to="/signup" prompt="Não tem uma conta?">
          Cadastre-se
        </AuthSwitchLink>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}

        <FormField
          id="login-email"
          name="email"
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            revalidate({ email: e.target.value, password })
          }}
          errors={fieldErrors.email}
        />
        <FormField
          id="login-password"
          name="password"
          label="Senha"
          type="password"
          placeholder="••••••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            revalidate({ email, password: e.target.value })
          }}
          errors={fieldErrors.password}
        />

        <Button type="submit" isLoading={submitting}>
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
