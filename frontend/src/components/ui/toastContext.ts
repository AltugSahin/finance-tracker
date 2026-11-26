import { createContext, useContext } from 'react'

export const ToastContext = createContext<((message: string) => void) | null>(null)

/** Returns a function that shows a short notification. */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) {
    throw new Error('useToast needs a ToastProvider')
  }
  return show
}
