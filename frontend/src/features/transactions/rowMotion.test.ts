import { describe, expect, it } from 'vitest'
import tokens from '../../styles/tokens.css?raw'
import { enterFrom, leaveTo, motionTokens } from './rowMotion'

describe('row motion', () => {
  it('animates only the new row entering and the deleted row leaving', () => {
    const change = { added: 1, deleted: 2, reduced: false }

    expect(enterFrom(1, change)).toEqual({ opacity: 0, y: -8 })
    expect(enterFrom(3, change)).toBe(false)
    expect(leaveTo(2, change)).toMatchObject({ scale: 0.9, transition: { duration: 0.15 } })
    expect(leaveTo(3, change)).toEqual({ opacity: 0, transition: { duration: 0 } })
  })

  it('is instant when reduced motion is requested', () => {
    const change = { added: 1, deleted: 2, reduced: true }

    expect(enterFrom(1, change)).toBe(false)
    expect(leaveTo(2, change)).toEqual({ opacity: 0, transition: { duration: 0 } })
  })

  it('uses the same values as the design tokens', () => {
    const normal = tokens.split('@media (prefers-reduced-motion: reduce)')[0]

    expect(normal).toContain(`--motion-panel: ${motionTokens.panel * 1000}ms;`)
    expect(normal).toContain(`--motion-micro: ${motionTokens.micro * 1000}ms;`)
    expect(normal).toContain(`--ease-enter: cubic-bezier(${motionTokens.enter.join(', ')});`)
    expect(normal).toContain(`--ease-exit: cubic-bezier(${motionTokens.exit.join(', ')});`)
  })
})
