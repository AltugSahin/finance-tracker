import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import styles from '../styles/components.css?raw'
import { renderSignedIn } from '../test/renderApp'

const NARROW = '@media (max-width: 48rem)'

/**
 * jsdom does not evaluate media queries, so the stylesheet is rewritten for one screen width: the
 * narrow screen rules are unwrapped where they stand, or dropped, and other media rules dropped.
 */
function stylesFor(width: 'desktop' | 'narrow') {
  let css = styles.replace(/\/\*[\s\S]*?\*\//g, '')
  for (let at = css.search(/@(media|container)/); at >= 0; at = css.search(/@(media|container)/)) {
    const open = css.indexOf('{', at)
    let depth = 1
    let end = open + 1
    for (; depth > 0; end++) {
      depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0
    }
    const keep = width === 'narrow' && css.slice(at, open).trim() === NARROW
    css = css.slice(0, at) + (keep ? css.slice(open + 1, end - 1) : '') + css.slice(end)
  }
  return css
}

async function openAt(width: 'desktop' | 'narrow') {
  const style = document.createElement('style')
  style.textContent = stylesFor(width)
  document.head.append(style)
  renderSignedIn('/accounts', { 'GET /accounts': [200, []] })
  await screen.findByRole('heading', { name: 'Hesaplar' })
}

const toggle = () => screen.queryByRole('button', { name: /^Menüyü/ })
const menuLink = () => screen.queryByRole('link', { name: 'İşlemler' })

beforeEach(() => localStorage.clear())
afterEach(() => {
  document.head.querySelectorAll('style').forEach((style) => style.remove())
  vi.unstubAllGlobals()
})

describe('menu buttons by screen width', () => {
  it('has no open or close button on the desktop, where the menu is always shown', async () => {
    await openAt('desktop')

    // Absent from the accessibility tree, not merely out of sight
    expect(toggle()).not.toBeInTheDocument()
    expect(document.querySelector('.sidebar__toggle')).not.toBeVisible()
    expect(menuLink()).toBeVisible()
    expect(screen.getByRole('button', { name: 'Çıkış yap' })).toBeVisible()
  })

  it('shows the button on a narrow screen and the menu only once opened', async () => {
    await openAt('narrow')
    expect(toggle()).toHaveAccessibleName('Menüyü aç')
    expect(toggle()).toBeVisible()
    expect(menuLink()).not.toBeInTheDocument()

    await userEvent.click(toggle()!)

    expect(toggle()).toHaveAccessibleName('Menüyü kapat')
    expect(menuLink()).toBeVisible()
  })

  it('draws a tooltip bubble only for buttons that have a tooltip text', async () => {
    await openAt('narrow')

    expect(toggle()).not.toHaveAttribute('data-tooltip')
    // Without the attribute selector an empty dark bubble appears above such a button
    expect(styles).not.toMatch(/\.icon-button(:hover|:focus-visible)?::after/)
    expect(styles).toMatch(/\.icon-button\[data-tooltip\]::after/)
  })

  it('keeps the name of the application on one line beside its mark', () => {
    expect(styles).toMatch(/\.brand\s*{[^}]*align-items: center;[^}]*white-space: nowrap/)
    expect(styles).toMatch(/\.brand__mark\s*{[^}]*flex-shrink: 0/)
  })
})
