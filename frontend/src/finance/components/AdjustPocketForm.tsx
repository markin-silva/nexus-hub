import { useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { useZodForm } from '../../forms/useZodForm'
import { useToast } from '../../toast/useToast'
import { amountToInput, formatMoney, parseAmount } from '../money'
import { useAdjustPocket } from '../queries'
import { makeAdjustSchema } from '../schemas'
import { splitApiError } from '../serverErrors'
import type { Account } from '../types'

interface AdjustPocketFormProps {
  account: Account
  competence: string
  onDone: () => void
}

export function AdjustPocketForm({ account, competence, onDone }: AdjustPocketFormProps) {
  const toast = useToast()
  const adjust = useAdjustPocket()
  const [error, setError] = useState<string | null>(null)

  const schema = useMemo(() => makeAdjustSchema(account.currency), [account.currency])
  const form = useZodForm(schema, {
    new_balance: amountToInput(account.balance_minor, account.currency),
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null)
    try {
      await adjust.mutateAsync({
        accountId: account.id,
        newBalanceMinor: parseAmount(data.new_balance, account.currency)!,
        competence,
      })
      toast.show('Saldo da caixinha ajustado.')
      onDone()
    } catch (caught) {
      const { fields, message } = splitApiError(caught)
      form.setServerErrors(fields)
      setError(message)
    }
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        O saldo continua sendo a soma dos lançamentos: a diferença vira uma receita em{' '}
        <strong>Rendimentos</strong> ou uma despesa em <strong>Outros</strong>.
      </p>
      {error && <Alert>{error}</Alert>}

      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <span className="text-slate-600 dark:text-slate-400">Saldo atual registrado</span>
        <span className="font-semibold tabular-nums">
          {formatMoney(account.balance_minor, account.currency)}
        </span>
      </div>
      <FormField
        id="adjust-balance"
        label={`Novo valor atual (${account.currency})`}
        inputMode="decimal"
        autoComplete="off"
        {...form.field('new_balance')}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={adjust.isPending}>
          Aplicar Ajuste
        </Button>
      </div>
    </form>
  )
}
