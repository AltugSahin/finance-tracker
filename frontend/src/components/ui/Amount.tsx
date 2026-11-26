import { useTranslation } from 'react-i18next'
import { currentLanguage } from '../../i18n'
import { formatAmount, type AmountKind } from '../../lib/formatAmount'

interface AmountProps {
  value: string
  currency: string
  kind?: AmountKind
}

export function Amount({ value, currency, kind = 'balance' }: AmountProps) {
  // Re-renders when the language changes
  useTranslation()
  const text = formatAmount(value, currency, kind, currentLanguage())
  const tone = text.startsWith('+') ? 'income' : text.startsWith('−') ? 'expense' : 'zero'
  return <span className={`amount amount--${tone}`}>{text}</span>
}
