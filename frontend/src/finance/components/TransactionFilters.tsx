import { Search } from 'lucide-react'
import type { KindFilter } from '../filters'
import type { Account, Category, StatusFilter } from '../types'

interface TransactionFiltersProps {
  values: {
    kind?: KindFilter
    status?: StatusFilter
    category_id?: number
    account_id?: number
    q?: string
  }
  accounts: Account[]
  categories: Category[]
  onChange: (patch: Record<string, string>) => void
}

const select =
  'min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'

// Search and filters of the transactions tab. The selects carry their label in the first
// option ("Tipo: Todos") to keep the bar compact.
export function TransactionFilters({
  values,
  accounts,
  categories,
  onChange,
}: TransactionFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative max-w-md flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Buscar por descrição"
          placeholder="Buscar por descrição..."
          value={values.q ?? ''}
          onChange={(event) => onChange({ q: event.target.value })}
          className="min-h-11 w-full rounded-lg border border-slate-200 bg-white pr-3.5 pl-10 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <select
          aria-label="Tipo"
          className={select}
          value={values.kind ?? ''}
          onChange={(event) => onChange({ kind: event.target.value })}
        >
          <option value="">Tipo: Todos</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
          <option value="transfer">Transferências</option>
        </select>
        <select
          aria-label="Status"
          className={select}
          value={values.status ?? ''}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          <option value="">Status: Todos</option>
          <option value="paid">Pago</option>
          <option value="pending">Pendente</option>
          <option value="overdue">Vencido</option>
          <option value="canceled">Cancelado</option>
        </select>
        <select
          aria-label="Categoria"
          className={select}
          value={values.category_id ?? ''}
          onChange={(event) => onChange({ category_id: event.target.value })}
        >
          <option value="">Categoria: Todas</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name} ({category.kind === 'income' ? 'Rec' : 'Desp'})
            </option>
          ))}
        </select>
        <select
          aria-label="Conta"
          className={select}
          value={values.account_id ?? ''}
          onChange={(event) => onChange({ account_id: event.target.value })}
        >
          <option value="">Conta: Todas</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
