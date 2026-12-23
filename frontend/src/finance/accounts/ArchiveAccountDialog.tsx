import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../toast/useToast'
import { splitApiError } from '../serverErrors'
import type { Account } from '../types'
import { useArchiveAccount } from './queries'

export function ArchiveAccountDialog({ account, onDone }: { account: Account; onDone: () => void }) {
  const toast = useToast()
  const archive = useArchiveAccount()
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setError(null)
    try {
      await archive.mutateAsync(account.id)
      toast.show('Conta arquivada.')
      onDone()
    } catch (caught) {
      setError(splitApiError(caught).message)
    }
  }

  return (
    <div className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-slate-700 dark:text-slate-300">
        Arquivar <strong>{account.name}</strong>? A conta e os lançamentos dela deixam de aparecer e
        não entram mais em nenhum saldo ou total.
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="button" onClick={confirm} isLoading={archive.isPending}>
          Arquivar
        </Button>
      </div>
    </div>
  )
}
