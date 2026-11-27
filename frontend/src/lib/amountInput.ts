import type { Language } from '../i18n'

const notations = {
  tr: { pattern: /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/, grouping: /\./g, decimal: ',' },
  en: { pattern: /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/, grouping: /,/g, decimal: '.' },
}

/**
 * Reads a typed amount ("1.234,56" in Turkish, "1,234.56" in English) into the API's form
 * ("1234.56"). Strict, so that the other notation is rejected instead of misread. Returns null when
 * invalid.
 */
export function parseAmountInput(text: string, language: Language): string | null {
  const { pattern, grouping, decimal } = notations[language]
  const value = text.trim()
  if (!pattern.test(value)) {
    return null
  }
  const plain = value.replace(grouping, '').replace(decimal, '.')
  const integerDigits = plain.replace('-', '').split('.')[0].length
  return integerDigits <= 15 ? plain : null
}

/** The reverse, for filling a form from an API value. */
export function toAmountInput(value: string, language: Language): string {
  return value.replace('.', notations[language].decimal)
}

/** An amount above zero, as transactions need; the type carries the direction. */
export function parsePositiveAmount(text: string, language: Language): string | null {
  const parsed = parseAmountInput(text, language)
  return parsed !== null && !parsed.startsWith('-') && /[1-9]/.test(parsed) ? parsed : null
}
