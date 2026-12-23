import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { SelectField } from '../../components/ui/SelectField'
import { useZodForm } from '../../forms/useZodForm'
import { useToast } from '../../toast/useToast'
import { CURRENCIES, formatMoney, parseAmount } from '../money'
import { splitApiError } from '../serverErrors'
import type { Account } from '../types'
import { useCreateAccount, useUpdateAccount } from './queries'
import { makeCreateAccountSchema, makeEditAccountSchema } from './schemas'

const createSchema = makeCreateAccountSchema()
const editSchema = makeEditAccountSchema()

const KIND_OPTIONS = (
  <>
    <option value="checking">Conta corrente</option>
    <option value="pocket">Caixinha</option>
  </>
)

// Creates an account, or edits one when `account` is given. Editing changes only the name and
// the kind: the currency and the opening balance are shown as plain text.
export function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  return account ? (
    <EditForm account={account} onDone={onDone} />
  ) : (
    <CreateForm onDone={onDone} />
  )
}

function CreateForm({ onDone }: { onDone: () => void }) {
  const toast = useToast()
  const create = useCreateAccount()
  const [error, setError] = useState<string | null>(null)

  const form = useZodForm(createSchema, {
    name: '',
    kind: 'checking' as const,
    currency: 'BRL',
    opening_balance: '0,00',
  })
  const incomplete = !form.values.name.trim() || !form.values.opening_balance.trim()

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
          {KIND_OPTIONS}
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
      <p className="text-xs text-slate-600 dark:text-slate-400">
        A moeda e o saldo de abertura não podem ser alterados depois.
      </p>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={incomplete} isLoading={create.isPending}>
          Criar Conta
        </Button>
      </div>
    </form>
  )
}

function EditForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const toast = useToast()
  const update = useUpdateAccount(account.id)
  const [error, setError] = useState<string | null>(null)

  const form = useZodForm(editSchema, { name: account.name, kind: account.kind })
  const incomplete = !form.values.name.trim()

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    try {
      await update.mutateAsync(data)
      toast.show('Conta atualizada.')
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

      <FormField id="account-name" label="Nome" autoComplete="off" {...form.field('name')} />
      <SelectField id="account-kind" label="Tipo" {...form.field('kind')}>
        {KIND_OPTIONS}
      </SelectField>

      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
        <div>
          <dt className="text-xs text-slate-600 dark:text-slate-400">Moeda</dt>
          <dd className="font-medium">{account.currency}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-600 dark:text-slate-400">Saldo de abertura</dt>
          <dd className="font-medium tabular-nums">
            {formatMoney(account.opening_balance_minor, account.currency)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={incomplete} isLoading={update.isPending}>
          Salvar
        </Button>
      </div>
    </form>
  )
}
