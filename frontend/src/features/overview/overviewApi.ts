import { api } from '../../api/api'
import { listTransactions, type Transaction } from '../transactions/transactionsApi'

export const RECENT_COUNT = 5

export interface MonthTotals {
  month: number
  income: string
  expense: string
  net: string
}

export interface MonthlyReport {
  currency: string
  months: MonthTotals[]
}

export interface CategoryShare {
  /** Null, like the name, for transactions without a category. */
  categoryId: number | null
  name: string | null
  color: string | null
  total: string
  share: string
}

export interface CategoryReport {
  currency: string
  total: string
  categories: CategoryShare[]
}

// Under "transactions", so that changing a transaction refreshes them
export const overviewKeys = {
  monthly: (year: number) => ['transactions', 'monthly', year] as const,
  byCategory: (from: string, to: string) => ['transactions', 'by-category', from, to] as const,
  recent: (accountIds: number[]) => ['transactions', 'recent', ...accountIds] as const,
}

export const fetchMonthly = (year: number) => api<MonthlyReport[]>(`/reports/monthly?year=${year}`)

export const fetchByCategory = (from: string, to: string) =>
  api<CategoryReport[]>(`/reports/by-category?from=${from}&to=${to}`)

/**
 * The newest transactions of the given accounts. The list endpoint cannot filter by currency, so each
 * account of the currency is asked and the results are merged.
 */
export async function fetchRecent(accountIds: number[]): Promise<Transaction[]> {
  const pages = await Promise.all(
    accountIds.map((id) =>
      listTransactions(`accountId=${id}&sort=date%2Cdesc&size=${RECENT_COUNT}`),
    ),
  )
  return pages
    .flatMap((page) => page.items)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, RECENT_COUNT)
}

/** First and last day of the month containing the given yyyy-mm-dd date. */
export function monthRange(date: string) {
  const [year, month] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const prefix = date.slice(0, 7)
  return { year, month, from: `${prefix}-01`, to: `${prefix}-${lastDay}` }
}
