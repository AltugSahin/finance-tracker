import { describe, expect, it } from 'vitest'
import tokens from './tokens.css?raw'

function themes() {
  const block = (selector: string) => {
    const from = tokens.indexOf(selector)
    const body = tokens.slice(tokens.indexOf('{', from) + 1, tokens.indexOf('}', from))
    return Object.fromEntries(
      [...body.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
    )
  }
  return { light: block(':root {'), dark: block(":root[data-theme='dark']") }
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((value) => {
    const s = value / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: number[], b: number[]) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

/** The colour seen when a share of "tint" covers "base", as color-mix does. */
const mix = (tint: string, base: string, share: number) =>
  channels(tint).map((value, i) => value * share + channels(base)[i] * (1 - share))

describe.each(Object.entries(themes()))('%s theme contrast (WCAG AA)', (_, color) => {
  it.each(['text', 'muted', 'accent', 'income', 'expense'])('%s text is readable', (name) => {
    for (const surface of ['card', 'bg']) {
      expect(ratio(channels(color[name]), channels(color[surface]))).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps text readable on buttons, tints and highlighted rows', () => {
    expect(ratio(channels(color['on-accent']), channels(color.accent))).toBeGreaterThanOrEqual(4.5)
    // The selected menu item and filter chips, and the hovered table row
    expect(ratio(channels(color.text), mix(color.accent, color.card, 0.16))).toBeGreaterThanOrEqual(
      4.5,
    )
    for (const name of ['text', 'muted', 'income', 'expense']) {
      expect(
        ratio(channels(color[name]), mix(color.accent, color.card, 0.06)),
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('gives field borders at least 3:1', () => {
    expect(ratio(channels(color['field-border']), channels(color.card))).toBeGreaterThanOrEqual(3)
  })
})
