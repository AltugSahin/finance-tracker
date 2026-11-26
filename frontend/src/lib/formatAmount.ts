import type { Language } from '../i18n'

export type AmountKind = 'income' | 'expense' | 'balance'

const locales: Record<Language, string> = { tr: 'tr-TR', en: 'en-US' }

/**
 * Formats an API amount (a decimal string) without going through a floating point number.
 * Income is shown with "+", expenses with a true minus sign; a balance keeps its own sign.
 */
export function formatAmount(
  value: string,
  currency: string,
  kind: AmountKind = 'balance',
  language: Language = 'tr',
): string {
  const negative = value.startsWith('-')
  const absolute = negative ? value.slice(1) : value
  const formatted = new Intl.NumberFormat(locales[language], {
    style: 'currency',
    currency,
  }).format(absolute as Intl.StringNumericLiteral)
  const zero = /^0+(\.0+)?$/.test(absolute)

  if (zero) {
    return formatted
  }
  const minus = kind === 'expense' || (kind === 'balance' && negative)
  return `${minus ? '−' : '+'}${formatted}`
}
