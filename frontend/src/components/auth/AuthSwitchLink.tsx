import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

// Route switch at the bottom of the auth card, e.g. "Já tem uma conta? Entrar".
export function AuthSwitchLink({
  to,
  prompt,
  children,
}: {
  to: string
  prompt: string
  children: ReactNode
}) {
  return (
    <>
      {prompt}{' '}
      <Link to={to} className="font-medium text-orange-600 hover:underline dark:text-orange-400">
        {children}
      </Link>
    </>
  )
}
