/** Exact arithmetic on the API's decimal strings (at most two decimals), counted in cents. */
export function toCents(value: string): bigint {
  const negative = value.startsWith('-')
  const [whole, fraction = ''] = (negative ? value.slice(1) : value).split('.')
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2))
  return negative ? -cents : cents
}

export function fromCents(cents: bigint): string {
  const absolute = cents < 0n ? -cents : cents
  const fraction = String(absolute % 100n).padStart(2, '0')
  return `${cents < 0n ? '-' : ''}${absolute / 100n}.${fraction}`
}

export function sumAmounts(values: string[]): string {
  return fromCents(values.reduce((total, value) => total + toCents(value), 0n))
}
