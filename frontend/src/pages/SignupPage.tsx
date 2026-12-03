import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { signup } from '../api/session'
import { signupSchema } from '../auth/schemas'
import { useZodForm } from '../forms/useZodForm'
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
  const form = useZodForm(signupSchema, { email: '', password: '', passwordConfirmation: '' })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session.data) return <Navigate to="/" replace />

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    setSubmitting(true)

    try {
      // Signup logs the user in on the server, so the session is ready on success.
      const user = await signup({
        email: data.email,
        password: data.password,
        password_confirmation: data.passwordConfirmation,
      })
      queryClient.setQueryData(SESSION_QUERY_KEY, user)
      toast.show('Conta criada com sucesso!')
      navigate('/', { replace: true })
    } catch (caught) {
      if (caught instanceof ApiError && Object.keys(caught.errors).length > 0) {
        // The API names the confirmation field `password_confirmation`; the form uses camelCase.
        form.setServerErrors({
          email: caught.errors.email,
          password: caught.errors.password,
          passwordConfirmation: caught.errors.password_confirmation,
        })
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  })

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Comece a organizar seus módulos em um só lugar"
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
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          {...form.field('email')}
        />
        <FormField
          id="signup-password"
          label="Senha"
          type="password"
          placeholder="Mínimo de 8 caracteres"
          autoComplete="new-password"
          {...form.field('password')}
        />
        <FormField
          id="signup-password-confirmation"
          label="Confirmar senha"
          type="password"
          placeholder="Repita sua senha"
          autoComplete="new-password"
          {...form.field('passwordConfirmation')}
        />

        <Button type="submit" isLoading={submitting}>
          Criar conta
        </Button>
      </form>
    </AuthLayout>
  )
}
