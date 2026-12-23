import { Modal } from '../../components/ui/Modal'
import type { Account, Category, Transaction } from '../types'
import { AccountForm } from './AccountForm'
import { AdjustPocketForm } from './AdjustPocketForm'
import { TransactionForm } from './TransactionForm'
import { TransferForm } from './TransferForm'

export type ModalState =
  | null
  | { type: 'transaction'; transaction?: Transaction }
  | { type: 'transfer' }
  | { type: 'account' }
  | { type: 'adjust'; account: Account }

interface FinanceModalsProps {
  modal: ModalState
  accounts: Account[]
  categories: Category[]
  currency: string
  competence: string
  onClose: () => void
}

// The dialog currently open in the finance module. Only one at a time; it is mounted when it
// opens, so every form starts from its initial values.
export function FinanceModals({
  modal,
  accounts,
  categories,
  currency,
  competence,
  onClose,
}: FinanceModalsProps) {
  if (!modal) return null

  switch (modal.type) {
    case 'transaction':
      return (
        <Modal
          title={modal.transaction ? 'Editar Lançamento' : 'Novo Lançamento'}
          onClose={onClose}
        >
          <TransactionForm
            accounts={accounts}
            categories={categories}
            transaction={modal.transaction}
            defaultCurrency={currency}
            defaultCompetence={competence}
            onDone={onClose}
          />
        </Modal>
      )
    case 'transfer':
      return (
        <Modal title="Transferência entre Contas" onClose={onClose}>
          <TransferForm accounts={accounts} defaultCurrency={currency} onDone={onClose} />
        </Modal>
      )
    case 'account':
      return (
        <Modal title="Nova Conta ou Caixinha" size="md" onClose={onClose}>
          <AccountForm defaultCurrency={currency} onDone={onClose} />
        </Modal>
      )
    case 'adjust':
      return (
        <Modal title="Ajustar Valor da Caixinha" size="md" onClose={onClose}>
          <AdjustPocketForm account={modal.account} competence={competence} onDone={onClose} />
        </Modal>
      )
  }
}
