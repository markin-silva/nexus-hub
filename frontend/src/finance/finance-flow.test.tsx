import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../components/ui/ToastContainer'
import { FinanceLayout } from '../pages/finance/FinanceLayout'
import { OverviewPage } from '../pages/finance/OverviewPage'
import { TransactionsPage } from '../pages/finance/TransactionsPage'
import { ThemeProvider } from '../theme/ThemeProvider'
import { resetMockDb } from './api'

const session = { id: 1, email: 'ana@example.com' }

function renderAt(path: string) {
  // The layout shows the e-mail from the session query; nothing else calls the API.
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(session)))),
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/finance/beta" element={<FinanceLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="transactions" element={<TransactionsPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  )
}

function rowOf(text: string) {
  return screen.getByText(text).closest('li') as HTMLElement
}

describe('finance overview', () => {
  beforeEach(resetMockDb)
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows the indicators, accounts and categories of the selected currency', async () => {
    renderAt('/finance/beta')

    const kpis = await screen.findByRole('region', { name: 'Indicadores' })
    expect(within(kpis).getByText('Saldo Atual')).toBeInTheDocument()
    expect(within(kpis).getByText('Resultado')).toBeInTheDocument()

    const accounts = screen.getByRole('region', { name: 'Contas e caixinhas' })
    expect(within(accounts).getByText('Nubank')).toBeInTheDocument()
    expect(within(accounts).queryByText('Wise')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Despesas por categoria' })).toHaveTextContent(
      'Moradia',
    )
  })

  it('switches the whole module to another currency', async () => {
    renderAt('/finance/beta')
    await screen.findByRole('region', { name: 'Indicadores' })

    await userEvent.click(screen.getByRole('button', { name: /USD/ }))

    const accounts = screen.getByRole('region', { name: 'Contas e caixinhas' })
    expect(await within(accounts).findByText('Wise')).toBeInTheDocument()
    expect(within(accounts).queryByText('Nubank')).not.toBeInTheDocument()
  })

  it('steps the competence month and keeps it in the URL-driven header', async () => {
    renderAt('/finance/beta?from=2026-12&to=2026-12')
    expect(await screen.findByText('Dezembro de 2026')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Mês seguinte' }))

    expect(await screen.findByText('Janeiro de 2027')).toBeInTheDocument()
  })

  it('adjusts a pocket by recording the difference as a transaction', async () => {
    renderAt('/finance/beta')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Ajustar valor de Reserva de emergência' }),
    )

    const dialog = await screen.findByRole('dialog', { name: 'Ajustar Valor da Caixinha' })
    const field = within(dialog).getByLabelText(/Novo valor atual/)
    await userEvent.clear(field)
    await userEvent.type(field, '20.000,00')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Aplicar Ajuste' }))

    expect(await screen.findByText('Saldo da caixinha ajustado.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('creates an account from the overview', async () => {
    renderAt('/finance/beta')
    await userEvent.click(await screen.findByRole('button', { name: 'Nova Conta' }))

    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Nome'), 'Inter')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Criar Conta' }))

    const accounts = screen.getByRole('region', { name: 'Contas e caixinhas' })
    expect(await within(accounts).findByText('Inter')).toBeInTheDocument()
  })

  it('rejects a transfer between accounts with different currencies', async () => {
    renderAt('/finance/beta')
    await userEvent.click(await screen.findByRole('button', { name: 'Transferir' }))

    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByLabelText(/Conta de destino/))
    await userEvent.click(screen.getByRole('option', { name: 'Wise (USD)' }))
    await userEvent.type(within(dialog).getByLabelText(/Valor/), '10,00')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar Transferência' }))

    expect(await within(dialog).findByText('As contas devem ter a mesma moeda')).toBeInTheDocument()
  })

  it('closes a dialog with Escape', async () => {
    renderAt('/finance/beta')
    await userEvent.click(await screen.findByRole('button', { name: 'Novo Lançamento' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('finance transactions', () => {
  beforeEach(resetMockDb)
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('lists the month with transactions and transfers of the selected currency', async () => {
    renderAt('/finance/beta/transactions')

    expect(await screen.findByText('Conta de luz')).toBeInTheDocument()
    expect(screen.queryByText('Freelance')).not.toBeInTheDocument()
  })

  it('switches the period with a shortcut', async () => {
    renderAt('/finance/beta/transactions')
    await screen.findByText('Conta de luz')

    await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))

    expect(await screen.findByText('Aluguel')).toBeInTheDocument()
    expect(screen.queryByText('Conta de luz')).not.toBeInTheDocument()
  })

  it('filters by status and by type', async () => {
    renderAt('/finance/beta/transactions')
    await screen.findByText('Conta de luz')

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'paid')
    expect(screen.queryByText('Conta de luz')).not.toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Status'), '')
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'transfer')
    expect(screen.queryByText('Conta de luz')).not.toBeInTheDocument()
  })

  it('marks a pending transaction as paid and back', async () => {
    renderAt('/finance/beta/transactions')
    await screen.findByText('Conta de luz')

    await userEvent.click(
      within(rowOf('Conta de luz')).getByRole('button', { name: /Marcar como pago/ }),
    )

    expect(
      await within(rowOf('Conta de luz')).findByRole('button', { name: /Marcar como pendente/ }),
    ).toBeInTheDocument()
  })

  it('validates the transaction form inline before saving', async () => {
    renderAt('/finance/beta/transactions')
    await userEvent.click(await screen.findByRole('button', { name: 'Novo Lançamento' }))

    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Descrição'), 'Padaria')
    await userEvent.type(within(dialog).getByLabelText(/Valor/), 'abc')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar Lançamento' }))

    expect(
      await within(dialog).findByText('Informe um valor válido, como 218,90'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('Escolha uma categoria')).toBeInTheDocument()
  })

  it('creates a transaction and shows it in the list', async () => {
    renderAt('/finance/beta/transactions')
    await userEvent.click(await screen.findByRole('button', { name: 'Novo Lançamento' }))

    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Descrição'), 'Padaria')
    await userEvent.type(within(dialog).getByLabelText(/Valor/), '12,50')
    await userEvent.click(within(dialog).getByLabelText('Categoria'))
    await userEvent.click(screen.getByRole('option', { name: 'Alimentação' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar Lançamento' }))

    expect(await screen.findByText('Padaria')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('edits and deletes a transaction from its dialog', async () => {
    renderAt('/finance/beta/transactions')
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Conta de luz' }))

    const dialog = await screen.findByRole('dialog', { name: 'Editar Lançamento' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir lançamento' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar exclusão' }))

    expect(await screen.findByText('Lançamento excluído.')).toBeInTheDocument()
    expect(screen.queryByText('Conta de luz')).not.toBeInTheDocument()
  })
})
