import { useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/ui/SelectField'
import { useZodForm } from '../../forms/useZodForm'
import { useToast } from '../../toast/useToast'
import { todayIn } from '../dates'
import { parseAmount } from '../money'
import { useCreateTransfer } from '../queries'
import { makeTransferSchema } from '../schemas'
import { splitApiError } from '../serverErrors'
import type { Account } from '../types'

interface TransferFormProps {
  accounts: Account[]
  defaultCurrency: string
  onDone: () => void
}

export function TransferForm({ accounts, defaultCurrency, onDone }: TransferFormProps) {
  const toast = useToast()
  const create = useCreateTransfer()
  const [error, setError] = useState<string | null>(null)

  const schema = useMemo(() => makeTransferSchema(accounts), [accounts])
  const form = useZodForm(schema, {
    from_account_id: String(
      accounts.find((account) => account.currency === defaultCurrency)?.id ?? accounts[0]?.id ?? '',
    ),
    to_account_id: '',
    amount: '',
    occurred_on: todayIn(),
    description: '',
  })

  const currency = accounts.find(
    (account) => String(account.id) === form.values.from_account_id,
  )?.currency

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    const from = accounts.find((account) => String(account.id) === data.from_account_id)!
    try {
      await create.mutateAsync({
        from_account_id: from.id,
        to_account_id: Number(data.to_account_id),
        amount_minor: parseAmount(data.amount, from.currency)!,
        occurred_on: data.occurred_on,
        description: data.description.trim() || null,
      })
      toast.show('Transferência registrada.')
      onDone()
    } catch (caught) {
      const { fields, message } = splitApiError(caught)
      form.setServerErrors(fields)
      setError(message)
    }
  })

  const options = accounts.map((account) => (
    <option key={account.id} value={account.id}>
      {account.name} ({account.currency})
    </option>
  ))

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <SelectField id="transfer-from" label="Conta de origem" {...form.field('from_account_id')}>
        {options}
      </SelectField>
      <SelectField
        id="transfer-to"
        label="Conta de destino (inclusive caixinhas)"
        {...form.field('to_account_id')}
      >
        <option value="">Selecione</option>
        {options}
      </SelectField>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          id="transfer-amount"
          label={currency ? `Valor (${currency})` : 'Valor'}
          inputMode="decimal"
          placeholder="0,00"
          autoComplete="off"
          {...form.field('amount')}
        />
        <FormField id="transfer-date" label="Data" type="date" {...form.field('occurred_on')} />
      </div>
      <FormField
        id="transfer-description"
        label="Descrição (opcional)"
        placeholder="Ex.: Aporte na reserva de emergência"
        autoComplete="off"
        {...form.field('description')}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={create.isPending}>
          Confirmar Transferência
        </Button>
      </div>
    </form>
  )
}
