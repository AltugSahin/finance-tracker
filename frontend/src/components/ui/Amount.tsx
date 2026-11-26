import { formatAmount, type AmountKind } from '../../lib/formatAmount'

interface AmountProps {
  value: string
  currency: string
  kind?: AmountKind
}

export function Amount({ value, currency, kind = 'balance' }: AmountProps) {
  const text = formatAmount(value, currency, kind)
  const tone = text.startsWith('+') ? 'income' : text.startsWith('−') ? 'expense' : 'zero'
  return <span className={`amount amount--${tone}`}>{text}</span>
}
