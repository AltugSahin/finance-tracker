import type { ComponentProps } from 'react'

interface ButtonProps extends ComponentProps<'button'> {
  /** Filled, bordered, borderless, or destructive. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ variant = 'primary', type = 'button', className, ...rest }: ButtonProps) {
  const classes = ['button', `button--${variant}`, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...rest} />
}
