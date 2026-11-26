/**
 * False when the user asked for reduced motion, and also when that cannot be determined, so that
 * script-driven animation is opt-in.
 */
export function motionAllowed(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === false
}
