import { Box } from 'lucide-react'

// Brand mark: the icon in an orange tile, next to the product name.
export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-9 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-500">
        <Box className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <span className="text-base font-semibold tracking-tight">Nexus Hub</span>
    </div>
  )
}
