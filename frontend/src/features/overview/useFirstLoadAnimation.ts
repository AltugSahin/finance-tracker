import { useCallback, useEffect, useState } from 'react'

/** Long enough for the last staggered bar to finish. */
export const ENTRANCE_MS = 1200

// Survives navigation, so the entrance plays once per visit to the application
let played = false

/** For tests. */
export function resetFirstLoadAnimation() {
  played = false
}

/**
 * Whether charts and figures should animate in. True only for the first time data is shown; "skip"
 * ends it early, for example when the user switches to another currency or month.
 */
export function useFirstLoadAnimation(ready: boolean) {
  const [animate, setAnimate] = useState(() => !played)

  useEffect(() => {
    if (!ready) {
      return
    }
    played = true
    const timer = setTimeout(() => setAnimate(false), ENTRANCE_MS)
    return () => clearTimeout(timer)
  }, [ready])

  const skip = useCallback(() => {
    played = true
    setAnimate(false)
  }, [])

  return { animate, skip }
}
