import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { buttonClassName, type ButtonStyle } from './buttonStyles'

export function Button({
  variant,
  fullWidth,
  isLoading = false,
  className,
  children,
  disabled,
  ...buttonProps
}: ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyle & {
    isLoading?: boolean
  }) {
  return (
    <button
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonClassName({ variant, fullWidth, className })}
      {...buttonProps}
    >
      {isLoading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
