import type { Frequency } from './recurringApi'

/** Whether some months or years lack the start day, so the rule moves to the month's last day. */
export function movesToMonthEnd(frequency: Frequency, startDate: string): boolean {
  const day = Number(startDate.slice(8, 10))
  if (frequency === 'MONTHLY') {
    return day >= 29
  }
  return frequency === 'YEARLY' && startDate.slice(5) === '02-29'
}
