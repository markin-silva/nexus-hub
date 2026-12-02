import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { login } from '../api/session'
import { loginSchema } from '../auth/schemas'
import { SESSION_QUERY_KEY, useSession } from '../auth/useSession'
import { AuthSwitchLink } from '../components/auth/AuthSwitchLink'
import { HealthIndicator } from '../components/auth/HealthIndicator'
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

  if (session.data) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>)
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
      subtitle="Entre com seu e-mail e senha para continuar"
      footer={
        <AuthSwitchLink to="/signup" prompt="Não tem uma conta?">
          Cadastre-se
        </AuthSwitchLink>
      }
      bottomSlot={<HealthIndicator />}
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
          onChange={(e) => setEmail(e.target.value)}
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
          onChange={(e) => setPassword(e.target.value)}
          errors={fieldErrors.password}
        />

        <Button type="submit" isLoading={submitting}>
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
