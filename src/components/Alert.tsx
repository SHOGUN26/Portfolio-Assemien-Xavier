import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

const ICONS: Record<string, LucideIcon> = {
  success: CircleCheck,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
}

export function Alert({
  tone = 'info',
  children,
  className = '',
}: {
  tone?: 'success' | 'error' | 'warning' | 'info'
  children: ReactNode
  className?: string
}) {
  const Icon = ICONS[tone]
  const assertive = tone === 'error' || tone === 'warning'
  return (
    <div className={`alert alert--${tone} ${className}`.trim()} role={assertive ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div className="alert-body">{children}</div>
    </div>
  )
}
