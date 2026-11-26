import { api } from '../../api/api'
import type { CategoryType } from '../categories/categoriesApi'

export type TransactionType = CategoryType

/** The amount is a positive decimal string; the direction is given by the type. */
export interface Transaction {
  id: number
  accountId: number
  categoryId: number | null
  type: TransactionType
  amount: string
  /** yyyy-mm-dd */
  date: string
  description: string | null
  note: string | null
}

export type TransactionValues = Omit<Transaction, 'id'>

export interface TransactionPage {
  items: Transaction[]
  /** Zero based, as the API counts. */
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export const transactionKeys = {
  all: ['transactions'] as const,
  list: (query: string) => ['transactions', query] as const,
}

export const listTransactions = (query: string) => api<TransactionPage>(`/transactions?${query}`)

export const createTransaction = (values: TransactionValues) =>
  api<Transaction>('/transactions', { method: 'POST', body: values })

export const updateTransaction = (id: number, values: TransactionValues) =>
  api<Transaction>(`/transactions/${id}`, { method: 'PUT', body: values })

export const deleteTransaction = (id: number) =>
  api<void>(`/transactions/${id}`, { method: 'DELETE' })
