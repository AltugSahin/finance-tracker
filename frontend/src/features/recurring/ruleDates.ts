import type { Frequency } from './recurringApi'

/** Whether some months or years lack the start day, so the rule moves to the month's last day. */
export function movesToMonthEnd(frequency: Frequency, startDate: string): boolean {
  const day = Number(startDate.slice(8, 10))
  if (frequency === 'MONTHLY') {
    return day >= 29
  }
  return frequency === 'YEARLY' && startDate.slice(5) === '02-29'
}

/**
 * Where to find what a manual run just created. Transactions do not say which rule made them, so
 * this narrows by account, direction, dates and description.
 */
export function createdTransactionsLink(rule: {
  accountId: number
  type: string
  description: string | null
  from: string
  to: string
}): string {
  const params = new URLSearchParams({
    from: rule.from,
    to: rule.to,
    account: String(rule.accountId),
    type: rule.type,
  })
  if (rule.description) {
    params.set('q', rule.description.slice(0, 100))
  }
  return `/transactions?${params}`
}
