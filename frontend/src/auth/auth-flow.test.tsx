import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './RequireAuth'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { SignupPage } from '../pages/SignupPage'
import { ThemeProvider } from '../theme/ThemeProvider'
import { ToastProvider } from '../components/ui/ToastContainer'

const ana = { id: 1, email: 'ana@example.com' }

const unauthenticated = {
  type: 'about:blank',
  title: 'Unauthorized',
  status: 401,
  detail: 'You must be logged in to do this.',
  code: 'unauthenticated',
}

const invalidCredentials = {
  type: 'about:blank',
  title: 'Invalid credentials',
  status: 401,
  detail: 'The email or password is incorrect.',
  code: 'invalid_credentials',
}

function problem(body: object, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

// A fake server keyed by method and path, so each test states exactly what the API returns.
function fakeApi(routes: Record<string, () => Response>) {
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${input}`
    const handler = routes[key]
    if (!handler) throw new Error(`Unexpected request: ${key}`)
    return Promise.resolve(handler())
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route
                path="/"
                element={
                  <RequireAuth>
                    <HomePage />
                  </RequireAuth>
                }
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  )
}

describe('auth flow', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('redirects a logged-out visitor from the home page to login', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'GET /api/v1/health': () => new Response(JSON.stringify({ status: 'ok' })),
    })

    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
  })

  it('logs in and shows the home page', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/session': () => new Response(JSON.stringify(ana), { status: 201 }),
      'GET /api/v1/health': () => new Response(JSON.stringify({ status: 'ok' })),
    })

    renderAt('/login')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Logado como ana@example.com')).toBeInTheDocument()
  })

  it('shows the invalid credentials message from the problem response', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/session': () => problem(invalidCredentials, 401),
      'GET /api/v1/health': () => new Response(JSON.stringify({ status: 'ok' })),
    })

    renderAt('/login')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'wrong-password')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    )
  })

  it('signup logs the user in and lands on the home page', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/users': () => new Response(JSON.stringify(ana), { status: 201 }),
      'GET /api/v1/health': () => new Response(JSON.stringify({ status: 'ok' })),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText('Logado como ana@example.com')).toBeInTheDocument()
  })

  it('sends password_confirmation to the API on signup', async () => {
    const fetchMock = fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/users': () => new Response(JSON.stringify(ana), { status: 201 }),
      'GET /api/v1/health': () => new Response(JSON.stringify({ status: 'ok' })),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    await screen.findByText('Logado como ana@example.com')
    const signupCall = fetchMock.mock.calls.find(([url]) => url === '/api/v1/users')
    expect(JSON.parse(signupCall![1]!.body as string)).toEqual({
      email: 'ana@example.com',
      password: 'correct-horse',
      password_confirmation: 'correct-horse',
    })
  })

  it('validates signup inline and does not call the API when the input is invalid', async () => {
    const fetchMock = fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'not-an-email')
    await userEvent.type(screen.getByLabelText('Senha'), 'short')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'different')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(screen.getByText('A senha deve ter no mínimo 8 caracteres')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/v1/users')).toBe(false)
  })

  it('shows a mismatch error on the confirmation field', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-horse-batter')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText('As senhas não coincidem')).toBeInTheDocument()
  })

  it('maps server field errors from problem details to the matching input', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/users': () =>
        problem(
          {
            type: 'about:blank',
            title: 'Validation failed',
            status: 422,
            detail: 'Alguns campos são inválidos.',
            code: 'validation_failed',
            errors: { email: ['já está em uso'] },
          },
          422,
        ),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText('já está em uso')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('clears a field error as soon as the value becomes valid', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/login')
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'x')

    expect(screen.queryByText('Informe um e-mail válido')).not.toBeInTheDocument()
    expect(screen.queryByText('Informe sua senha')).not.toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'false')
  })

  it('clears the confirmation error once the passwords match', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-hors')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByText('As senhas não coincidem')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'e')

    expect(screen.queryByText('As senhas não coincidem')).not.toBeInTheDocument()
  })

  it('does not show the API status on the login screen', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
    expect(screen.queryByText(/API:/)).not.toBeInTheDocument()
  })

  it('shows an email error on blur with an invalid value, and clears it once fixed', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/login')
    const email = await screen.findByLabelText('E-mail')
    await userEvent.type(email, 'ana.example.com')
    expect(screen.queryByText('Informe um e-mail válido')).not.toBeInTheDocument()

    fireEvent.blur(email)
    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')

    await userEvent.clear(email)
    await userEvent.type(email, 'ana@example.com')
    expect(screen.queryByText('Informe um e-mail válido')).not.toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'false')
  })

  it('does not show an error on blur for an empty field that was never touched', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/signup')
    const password = await screen.findByLabelText('Senha')
    fireEvent.focus(password)
    expect(screen.queryByText('A senha deve ter no mínimo 8 caracteres')).not.toBeInTheDocument()

    fireEvent.blur(password)
    expect(await screen.findByText('A senha deve ter no mínimo 8 caracteres')).toBeInTheDocument()
  })

  it('shows the mismatch error on blur of the confirmation and clears it when they match', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('Senha'), 'correct-horse')
    const confirmation = screen.getByLabelText('Confirmar senha')
    await userEvent.type(confirmation, 'correct-hors')
    fireEvent.blur(confirmation)
    expect(await screen.findByText('As senhas não coincidem')).toBeInTheDocument()

    await userEvent.type(confirmation, 'e')
    expect(screen.queryByText('As senhas não coincidem')).not.toBeInTheDocument()
  })

  it('maps the API password_confirmation error to the confirmation field', async () => {
    fakeApi({
      'GET /api/v1/me': () => problem(unauthenticated, 401),
      'POST /api/v1/users': () =>
        problem(
          {
            type: 'about:blank',
            title: 'Validation failed',
            status: 422,
            detail: 'Alguns campos são inválidos.',
            code: 'validation_failed',
            errors: { password_confirmation: ['não é igual a Senha'] },
          },
          422,
        ),
    })

    renderAt('/signup')
    await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'correct-horse')
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText('não é igual a Senha')).toBeInTheDocument()
  })
})
