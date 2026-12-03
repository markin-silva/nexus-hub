import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { login } from '../api/session'
import { loginSchema } from '../auth/schemas'
import { useZodForm } from '../forms/useZodForm'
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
  const form = useZodForm(loginSchema, { email: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session.data) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    setSubmitting(true)

    try {
      const user = await login(data)
      queryClient.setQueryData(SESSION_QUERY_KEY, user)
      const from = (location.state as { from?: string } | null)?.from ?? '/'
      navigate(from, { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  })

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
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          {...form.field('email')}
        />
        <FormField
          id="login-password"
          label="Senha"
          type="password"
          placeholder="••••••••••••"
          autoComplete="current-password"
          {...form.field('password')}
        />

        <Button type="submit" isLoading={submitting}>
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
