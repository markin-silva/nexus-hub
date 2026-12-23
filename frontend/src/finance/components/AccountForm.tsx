import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/ui/SelectField'
import { useZodForm } from '../../forms/useZodForm'
import { useToast } from '../../toast/useToast'
import { CURRENCIES, parseAmount } from '../money'
import { useCreateAccount } from '../queries'
import { makeAccountSchema } from '../schemas'
import { splitApiError } from '../serverErrors'

const schema = makeAccountSchema()

export function AccountForm({
  defaultCurrency,
  onDone,
}: {
  defaultCurrency: string
  onDone: () => void
}) {
  const toast = useToast()
  const create = useCreateAccount()
  const [error, setError] = useState<string | null>(null)

  const form = useZodForm(schema, {
    name: '',
    kind: 'checking' as const,
    currency: defaultCurrency,
    opening_balance: '0,00',
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    try {
      await create.mutateAsync({
        name: data.name,
        kind: data.kind,
        currency: data.currency,
        opening_balance_minor: parseAmount(data.opening_balance, data.currency, true)!,
      })
      toast.show('Conta criada.')
      onDone()
    } catch (caught) {
      const { fields, message } = splitApiError(caught)
      form.setServerErrors(fields)
      setError(message)
    }
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <FormField
        id="account-name"
        label="Nome"
        placeholder="Ex.: Inter, Caixinha Carro..."
        autoComplete="off"
        {...form.field('name')}
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField id="account-kind" label="Tipo" {...form.field('kind')}>
          <option value="checking">Conta corrente</option>
          <option value="pocket">Caixinha</option>
        </SelectField>
        <SelectField id="account-currency" label="Moeda" {...form.field('currency')}>
          {CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </SelectField>
      </div>
      <FormField
        id="account-opening"
        label="Saldo de abertura"
        inputMode="decimal"
        autoComplete="off"
        {...form.field('opening_balance')}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={create.isPending}>
          Criar Conta
        </Button>
      </div>
    </form>
  )
}
