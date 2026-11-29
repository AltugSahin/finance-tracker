import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Trash2 } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import styles from '../../styles/components.css?raw'
import base from '../../styles/base.css?raw'
import { IconButton } from './IconButton'
import { PageHeader } from './PageHeader'

describe('icon button', () => {
  it('is named by its label, hides the icon and offers a short tooltip', async () => {
    const onClick = vi.fn()
    render(<IconButton icon={Trash2} danger label="Market: Sil" tooltip="Sil" onClick={onClick} />)

    const button = screen.getByRole('button', { name: 'Market: Sil' })
    expect(button).toHaveAttribute('data-tooltip', 'Sil')
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('icon-button--danger')
    expect(button.textContent).toBe('')
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is large enough to touch, turns red for deleting and rings only for the keyboard', () => {
    expect(styles).toMatch(/\.icon-button\s*{[^}]*width: var\(--touch-target\)/)
    expect(styles).toMatch(/\.icon-button--danger:hover[^{]*[^}]*color: var\(--color-expense\)/)
    expect(base).toMatch(/:focus:not\(:focus-visible\)\s*{\s*outline: none/)
  })
})

describe('page header', () => {
  it('gives the title, one line about the page and the main action', () => {
    render(<PageHeader title="İşlemler" description="Açıklama" action={<button>Yeni</button>} />)

    expect(screen.getByRole('heading', { level: 1, name: 'İşlemler' })).toBeInTheDocument()
    expect(screen.getByText('Açıklama')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yeni' })).toBeInTheDocument()
  })
})
