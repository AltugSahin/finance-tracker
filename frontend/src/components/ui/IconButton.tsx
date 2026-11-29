import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'aria-label'> {
  icon: LucideIcon
  /** The accessible name; it may say what the action applies to. */
  label: string
  /** The short text shown on hover and keyboard focus. */
  tooltip: string
  danger?: boolean
}

/** An action shown as an icon only. */
export function IconButton({ icon: Icon, label, tooltip, danger, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      className={danger ? 'icon-button icon-button--danger' : 'icon-button'}
      aria-label={label}
      // Drawn by CSS, so it does not repeat the name for screen readers
      data-tooltip={tooltip}
      {...rest}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}
