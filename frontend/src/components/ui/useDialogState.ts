import { useCallback, useState } from 'react'

/**
 * Keeps the content of a dialog while it animates closed. Every opening gets a new key, so a form
 * inside starts fresh.
 */
export function useDialogState<T>() {
  const [state, setState] = useState<{ open: boolean; content: T | null; key: number }>({
    open: false,
    content: null,
    key: 0,
  })

  const show = useCallback((content: T) => {
    setState((previous) => ({ open: true, content, key: previous.key + 1 }))
  }, [])
  const close = useCallback(() => {
    setState((previous) => ({ ...previous, open: false }))
  }, [])

  return { ...state, show, close }
}
