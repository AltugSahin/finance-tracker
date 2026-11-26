import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from './toastContext'

export const TOAST_VISIBLE_MS = 4000
/** Time for the leaving animation; the panel motion token. */
export const TOAST_LEAVE_MS = 220

interface Toast {
  id: number
  message: string
  leaving: boolean
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const show = useCallback((message: string) => {
    const id = nextId.current++
    setToasts((current) => [...current, { id, message, leaving: false }])
    setTimeout(() => {
      setToasts((current) =>
        current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
      )
      setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id))
      }, TOAST_LEAVE_MS)
    }, TOAST_VISIBLE_MS)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={toast.leaving ? 'toast toast--leaving' : 'toast'}>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
