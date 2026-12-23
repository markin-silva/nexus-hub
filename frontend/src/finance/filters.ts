import { useSearchParams } from 'react-router-dom'
import { normalizePeriod } from './period'
import type { StatusFilter, TransactionKind } from './types'

// The view state lives in the URL, so it survives a reload and can be shared:
//   ?from=2026-12&to=2026-12&currency=BRL           period and currency (every finance screen)
//   &status=overdue&kind=expense&category_id=3&q=   list filters (transactions screen)
// Anything unrecognized falls back to "no filter".
const STATUSES: StatusFilter[] = ['pending', 'paid', 'overdue', 'canceled']

export type KindFilter = TransactionKind | 'transfer'
const KINDS: KindFilter[] = ['income', 'expense', 'transfer']

// Keys carried between finance tabs. Filters stay on the tab that owns them.
export const SHARED_KEYS = ['from', 'to', 'currency']

function toId(value: string | null): number | undefined {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

export function useFinanceParams() {
  const [params, setParams] = useSearchParams()

  // Empty values remove the key from the URL.
  function update(patch: Record<string, string>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  const period = normalizePeriod(params.get('from'), params.get('to'))
  const sharedSearch = new URLSearchParams(
    SHARED_KEYS.flatMap((key) => (params.has(key) ? [[key, params.get(key)!]] : [])),
  ).toString()

  return { params, period, currencyParam: params.get('currency'), sharedSearch, update }
}

export function useListFilters() {
  const { params, update } = useFinanceParams()
  const status = params.get('status') as StatusFilter | null
  const kind = params.get('kind') as KindFilter | null

  return {
    filters: {
      account_id: toId(params.get('account_id')),
      category_id: toId(params.get('category_id')),
      kind: kind && KINDS.includes(kind) ? kind : undefined,
      status: status && STATUSES.includes(status) ? status : undefined,
      q: params.get('q') || undefined,
    },
    update,
  }
}
