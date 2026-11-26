export type ThemeChoice = 'system' | 'light' | 'dark'

// Keep in sync with the inline script in index.html
export const THEME_STORAGE_KEY = 'theme'

export function storedTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function saveTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') {
      localStorage.removeItem(THEME_STORAGE_KEY)
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, choice)
    }
  } catch {
    // Storage may be unavailable; the choice then lasts until reload
  }
}

/** "system" removes the attribute, so the stylesheet follows the operating system. */
export function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement
  const update = () => {
    if (choice === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', choice)
    }
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || reduced) {
    update()
    return
  }
  root.classList.add('theme-changing')
  void document.startViewTransition(update).finished.finally(() => {
    root.classList.remove('theme-changing')
  })
}
