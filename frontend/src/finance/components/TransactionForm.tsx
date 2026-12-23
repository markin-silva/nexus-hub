import { useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { SelectField } from '../../components/ui/SelectField'
import { useZodForm } from '../../forms/useZodForm'
import { useToast } from '../../toast/useToast'
import { amountToInput, parseAmount } from '../money'
import { useCreateTransaction, useDeleteTransaction, useUpdateTransaction } from '../queries'
import { makeTransactionSchema } from '../schemas'
import { splitApiError } from '../serverErrors'
import type { Account, Category, Transaction } from '../types'

interface TransactionFormProps {
  accounts: Account[]
  categories: Category[]
  // Present when editing; absent when creating.
  transaction?: Transaction
  // Pre-fills a new transaction with what the screen is showing.
  defaultCurrency: string
  defaultCompetence: string
  onDone: () => void
}

export function TransactionForm({
  accounts,
  categories,
  transaction,
  defaultCurrency,
  defaultCompetence,
  onDone,
}: TransactionFormProps) {
  const toast = useToast()
  const create = useCreateTransaction()
  const update = useUpdateTransaction(transaction?.id ?? 0)
  const remove = useDeleteTransaction()
  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const schema = useMemo(() => makeTransactionSchema(accounts, categories), [accounts, categories])
  const form = useZodForm(schema, {
    kind: transaction?.kind ?? 'expense',
    description: transaction?.description ?? '',
    amount: transaction ? amountToInput(transaction.amount_minor, transaction.currency) : '',
    account_id: String(
      transaction?.account_id ??
        accounts.find((account) => account.currency === defaultCurrency)?.id ??
        accounts[0]?.id ??
        '',
    ),
    category_id: transaction ? String(transaction.category_id) : '',
    status: transaction?.status ?? 'pending',
    competence: transaction?.competence ?? defaultCompetence,
    due_on: transaction?.due_on ?? '',
    paid_on: transaction?.paid_on ?? '',
  })

  const { values } = form
  const currency = accounts.find((account) => String(account.id) === values.account_id)?.currency
  const pending = create.isPending || update.isPending

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    const account = accounts.find((candidate) => String(candidate.id) === data.account_id)!
    const input = {
      account_id: account.id,
      category_id: Number(data.category_id),
      kind: data.kind,
      status: data.status,
      description: data.description,
      amount_minor: parseAmount(data.amount, account.currency)!,
      competence: data.competence,
      due_on: data.due_on || null,
      paid_on: data.paid_on || null,
    }

    try {
      if (transaction) await update.mutateAsync(input)
      else await create.mutateAsync(input)
      toast.show('Lançamento salvo.')
      onDone()
    } catch (caught) {
      const { fields, message } = splitApiError(caught)
      form.setServerErrors(fields)
      setError(message)
    }
  })

  async function handleDelete() {
    if (!transaction) return
    try {
      await remove.mutateAsync(transaction.id)
      toast.show('Lançamento excluído.')
      onDone()
    } catch (caught) {
      setError(splitApiError(caught).message)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <SegmentedControl
        label="Tipo"
        value={values.kind}
        options={[
          { value: 'expense', label: 'Despesa' },
          { value: 'income', label: 'Receita' },
        ]}
        onChange={(kind) => {
          form.setValue('kind', kind)
          form.setValue('category_id', '')
        }}
      />
      <SelectField id="tx-account" label="Conta" {...form.field('account_id')}>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} ({account.currency})
          </option>
        ))}
      </SelectField>
      <FormField
        id="tx-description"
        label="Descrição"
        placeholder="Ex.: Conta de luz, Supermercado..."
        autoComplete="off"
        {...form.field('description')}
      />
      <div className="grid grid-cols-2 gap-3">
        <FormField
          id="tx-amount"
          label={currency ? `Valor (${currency})` : 'Valor'}
          inputMode="decimal"
          placeholder="0,00"
          autoComplete="off"
          {...form.field('amount')}
        />
        <SelectField id="tx-category" label="Categoria" {...form.field('category_id')}>
          <option value="">Selecione</option>
          {categories
            .filter((category) => category.kind === values.kind)
            .map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
        </SelectField>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FormField
          id="tx-competence"
          label="Competência"
          type="month"
          {...form.field('competence')}
        />
        <FormField id="tx-due" label="Vencimento" type="date" {...form.field('due_on')} />
        <SelectField id="tx-status" label="Status" {...form.field('status')}>
          <option value="pending">Pendente</option>
          <option value="paid">Pago</option>
          {transaction && <option value="canceled">Cancelado</option>}
        </SelectField>
      </div>
      {values.status === 'paid' && (
        <FormField
          id="tx-paid"
          label="Data do pagamento (opcional)"
          type="date"
          {...form.field('paid_on')}
        />
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={pending}>
          Salvar Lançamento
        </Button>
      </div>

      {transaction &&
        (confirmingDelete ? (
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setConfirmingDelete(false)}>
              Manter lançamento
            </Button>
            <Button type="button" onClick={handleDelete} isLoading={remove.isPending}>
              Confirmar exclusão
            </Button>
          </div>
        ) : (
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setConfirmingDelete(true)}>
              Excluir lançamento
            </Button>
          </div>
        ))}
    </form>
  )
}
