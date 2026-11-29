import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description: string
  /** The main action of the page. */
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        <p className="page-header__description">{description}</p>
      </div>
      {action}
    </header>
  )
}
