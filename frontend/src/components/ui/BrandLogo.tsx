import { Hexagon } from 'lucide-react'

// Brand mark: the solid orange hexagon tile used on the auth cards, next to the product name.
export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-9 items-center justify-center rounded-lg bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950">
        <Hexagon className="size-5" strokeWidth={2.25} aria-hidden="true" />
      </div>
      <span className="text-base font-semibold tracking-tight">Nexus Hub</span>
    </div>
  )
}
