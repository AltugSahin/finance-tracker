import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Amount } from './Amount'
import { Dialog } from './Dialog'
import { TextField } from './Field'
import { Skeleton } from './Skeleton'
import { TOAST_LEAVE_MS, TOAST_VISIBLE_MS, ToastProvider } from './ToastProvider'
import { useToast } from './toastContext'

describe('Amount', () => {
  const text = (element: HTMLElement) => element.textContent!.replace(/\s/g, ' ')

  it.each([
    ['1234.50', 'income', '+₺1.234,50', 'amount--income'],
    ['1234.50', 'expense', '−₺1.234,50', 'amount--expense'],
    ['-10.00', 'balance', '−₺10,00', 'amount--expense'],
    ['10.00', 'balance', '+₺10,00', 'amount--income'],
    ['0.00', 'expense', '₺0,00', 'amount--zero'],
    // more digits than a floating point number can hold
    ['123456789012345.67', 'income', '+₺123.456.789.012.345,67', 'amount--income'],
  ] as const)('shows %s as %s', (value, kind, expected, tone) => {
    const { container } = render(<Amount value={value} currency="TRY" kind={kind} />)

    const element = container.firstElementChild as HTMLElement
    expect(text(element)).toBe(expected)
    expect(element).toHaveClass('amount', tone)
  })
})

describe('TextField', () => {
  it('announces its error with the input', () => {
    render(<TextField label="E-posta" error="Geçerli bir e-posta gir." />)

    const input = screen.getByLabelText('E-posta')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Geçerli bir e-posta gir.')
  })
})

describe('Skeleton', () => {
  it('tells screen readers that content is loading', () => {
    render(<Skeleton />)

    expect(screen.getByRole('status')).toHaveTextContent('Yükleniyor')
  })
})

describe('Dialog', () => {
  // jsdom has no modal dialogs
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  })

  it('follows the open property and reports closing', () => {
    const onClose = vi.fn()
    const view = (open: boolean) => (
      <Dialog open={open} title="Sil" onClose={onClose}>
        Emin misin?
      </Dialog>
    )
    const { rerender } = render(view(false))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(view(true))
    expect(screen.getByRole('dialog', { name: 'Sil' })).toBeInTheDocument()

    rerender(view(false))
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('ToastProvider', () => {
  afterEach(() => vi.useRealTimers())

  it('shows a message, then lets it leave', () => {
    vi.useFakeTimers()
    function Trigger() {
      const toast = useToast()
      return <button onClick={() => toast('Kaydedildi')}>kaydet</button>
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByText('Kaydedildi')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(TOAST_VISIBLE_MS))
    expect(screen.getByText('Kaydedildi')).toHaveClass('toast--leaving')

    act(() => vi.advanceTimersByTime(TOAST_LEAVE_MS))
    expect(screen.queryByText('Kaydedildi')).not.toBeInTheDocument()
  })
})
