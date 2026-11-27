import { api } from '../../api/api'
import type { TransactionType } from '../transactions/transactionsApi'

export const frequencies = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const

export type Frequency = (typeof frequencies)[number]

export interface RecurringRule {
  id: number
  accountId: number
  categoryId: number | null
  type: TransactionType
  amount: string
  description: string | null
  frequency: Frequency
  interval: number
  startDate: string
  endDate: string | null
  /** Null once the rule has no occurrences left. */
  nextRunDate: string | null
  active: boolean
}

/** "active" left out means unchanged on update, and true on create. */
export type RuleValues = Omit<RecurringRule, 'id' | 'nextRunDate' | 'active'> & {
  active?: boolean
}

export interface RunResult {
  created: number
  nextRunDate: string | null
}

export const recurringKeys = { all: ['recurring'] as const }

export const listRules = () => api<RecurringRule[]>('/recurring')

export const createRule = (values: RuleValues) =>
  api<RecurringRule>('/recurring', { method: 'POST', body: values })

export const updateRule = (id: number, values: RuleValues) =>
  api<RecurringRule>(`/recurring/${id}`, { method: 'PUT', body: values })

export const deleteRule = (id: number) => api<void>(`/recurring/${id}`, { method: 'DELETE' })

export const runRule = (id: number) => api<RunResult>(`/recurring/${id}/run`, { method: 'POST' })

/** The same rule with another "active", as the API only replaces whole rules. */
export function withActive(rule: RecurringRule, active: boolean): RuleValues {
  const { accountId, categoryId, type, amount, description } = rule
  const { frequency, interval, startDate, endDate } = rule
  return {
    accountId,
    categoryId,
    type,
    amount,
    description,
    frequency,
    interval,
    startDate,
    endDate,
    active,
  }
}
