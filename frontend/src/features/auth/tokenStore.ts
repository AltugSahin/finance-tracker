/**
 * The access token lives in localStorage, so a reload keeps the session. Any script running on the
 * page could read it; it expires after an hour.
 */
const KEY = 'accessToken'

export type SessionEnd = 'logout' | 'expired'

const listeners = new Set<() => void>()
// Used when storage is unavailable
let fallback: string | null = null
let ending: SessionEnd | null = null

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return fallback
  }
}

function write(token: string | null) {
  fallback = token
  try {
    if (token) {
      localStorage.setItem(KEY, token)
    } else {
      localStorage.removeItem(KEY)
    }
  } catch {
    // The in-memory copy is used instead
  }
  listeners.forEach((listener) => listener())
}

export const tokenStore = {
  get: read,

  /** Why the last session ended, if it did. */
  endReason: () => ending,

  start(token: string) {
    ending = null
    write(token)
  },

  end(reason: SessionEnd) {
    ending = reason
    write(null)
  },

  subscribe(listener: () => void) {
    listeners.add(listener)
    // Logging in or out in another tab
    window.addEventListener('storage', listener)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', listener)
    }
  },
}
