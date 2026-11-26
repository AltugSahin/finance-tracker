import { useEffect, useState } from 'react'
import { fromCents, toCents } from '../../lib/decimal'
import { motionAllowed } from '../../lib/motion'

// The --motion-count token; a test keeps them in step
export const COUNT_UP_MS = 600

/**
 * The value to display while counting from zero up to "value". Ends on exactly the given string.
 * Whether to count is decided when the component first appears, so later changes show at once.
 */
export function useCountUp(value: string, enabled: boolean): string {
  const [counting, setCounting] = useState(() => enabled && motionAllowed())
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!counting) {
      return
    }
    let frame = 0
    let started: number | undefined
    const step = (now: number) => {
      started ??= now
      const elapsed = Math.min(1, (now - started) / COUNT_UP_MS)
      if (elapsed < 1) {
        // Ease out
        setProgress(1 - (1 - elapsed) ** 3)
        frame = requestAnimationFrame(step)
      } else {
        setCounting(false)
      }
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [counting])

  if (!counting) {
    return value
  }
  return fromCents((toCents(value) * BigInt(Math.round(progress * 1000))) / 1000n)
}
