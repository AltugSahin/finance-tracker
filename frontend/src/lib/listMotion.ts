// Mirrors the motion tokens in styles/tokens.css; a test keeps them in step
export const motionTokens = {
  panel: 0.22,
  micro: 0.15,
  enter: [0.2, 0.8, 0.2, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
}

export interface RowChange {
  /** The row or card just created, which should enter. */
  added?: number
  /** The row just deleted, which should shrink away. */
  deleted?: number
  /** prefers-reduced-motion */
  reduced: boolean
}

const instant = { duration: 0 }

/** Only a new row enters; rows appearing through filtering or paging just appear. */
export function enterFrom(id: number, { added, reduced }: RowChange) {
  return id === added && !reduced ? { opacity: 0, y: -8 } : (false as const)
}

/** Only a deleted row shrinks away; rows leaving for other reasons just leave. */
export function leaveTo(id: number, { deleted, reduced }: RowChange) {
  return id === deleted && !reduced
    ? {
        opacity: 0,
        scale: 0.9,
        transition: { duration: motionTokens.micro, ease: motionTokens.exit },
      }
    : { opacity: 0, transition: instant }
}
