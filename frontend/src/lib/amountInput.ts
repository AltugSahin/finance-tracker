/**
 * Reads an amount typed in Turkish notation ("1.234,56") into the API's form ("1234.56"). Strict, so
 * that "12.50" is rejected instead of being read as 1250. Returns null when invalid.
 */
export function parseAmountInput(text: string): string | null {
  const value = text.trim()
  if (!/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(value)) {
    return null
  }
  const plain = value.replace(/\./g, '').replace(',', '.')
  const integerDigits = plain.replace('-', '').split('.')[0].length
  return integerDigits <= 15 ? plain : null
}

/** The reverse, for filling a form from an API value. */
export function toAmountInput(value: string): string {
  return value.replace('.', ',')
}
