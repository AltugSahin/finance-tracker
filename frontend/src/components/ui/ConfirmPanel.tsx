import type { ReactNode } from 'react'
import { Button } from './Button'

interface ConfirmPanelProps {
  children: ReactNode
  confirmLabel: string
  danger?: boolean
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Dialog content asking before an action. */
export function ConfirmPanel({
  children,
  confirmLabel,
  danger,
  pending,
  onConfirm,
  onCancel,
}: ConfirmPanelProps) {
  return (
    <>
      {children}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onCancel}>
          Vazgeç
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </>
  )
}
