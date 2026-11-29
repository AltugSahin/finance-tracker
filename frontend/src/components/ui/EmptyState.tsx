import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  children: ReactNode
  /** Replaces the general illustration with one about this list. */
  icon?: LucideIcon
}

export function EmptyState({ title, children, icon: Icon }: EmptyStateProps) {
  return (
    <div className="empty">
      {Icon ? (
        <span className="empty__icon">
          <Icon size={32} aria-hidden="true" />
        </span>
      ) : (
        <svg width="96" height="72" viewBox="0 0 96 72" fill="none" aria-hidden="true">
          <rect x="8" y="14" width="80" height="50" rx="10" stroke="currentColor" strokeWidth="2" />
          <path d="M8 28h80" stroke="currentColor" strokeWidth="2" />
          <rect x="58" y="40" width="30" height="14" rx="7" fill="var(--color-accent)" />
          <circle cx="67" cy="47" r="3" fill="var(--color-card)" />
          <path
            d="M20 48h18M20 56h10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      <h2>{title}</h2>
      <div>{children}</div>
    </div>
  )
}
