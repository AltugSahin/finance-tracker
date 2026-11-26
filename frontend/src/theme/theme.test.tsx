import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import tokens from '../styles/tokens.css?raw'
import { storedTheme } from './theme'
import { ThemeSwitch } from './ThemeSwitch'

describe('theme switch', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('follows the system by default', () => {
    render(<ThemeSwitch />)

    expect(screen.getByRole('radio', { name: 'Sistem' })).toBeChecked()
    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })

  it('applies and remembers a choice, and can return to the system', async () => {
    render(<ThemeSwitch />)

    await userEvent.click(screen.getByRole('radio', { name: 'Koyu' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(storedTheme()).toBe('dark')

    await userEvent.click(screen.getByRole('radio', { name: 'Sistem' }))
    expect(document.documentElement).not.toHaveAttribute('data-theme')
    expect(storedTheme()).toBe('system')
  })
})

describe('design tokens', () => {
  it('turns every motion duration off when reduced motion is requested', () => {
    const [normal, reduced] = tokens.split('@media (prefers-reduced-motion: reduce)')
    const durations = [...normal.matchAll(/(--motion-[a-z]+):/g)].map((match) => match[1])

    expect(durations.length).toBeGreaterThan(5)
    for (const duration of durations) {
      expect(reduced).toContain(`${duration}: 0ms;`)
    }
  })

  it('defines the same colours for the system and the chosen dark theme', () => {
    const dark = (from: string) =>
      from.slice(from.indexOf('{') + 1, from.indexOf('}')).replace(/\s+/g, ' ')
    const system = tokens.split("\n  :root:not([data-theme='light'])")[1]
    const chosen = tokens.split("\n:root[data-theme='dark']")[1]

    expect(dark(system).trim()).toBe(dark(chosen).trim())
  })
})
