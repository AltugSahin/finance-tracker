import { api } from '../../api/api'

export type AccountType = 'CASH' | 'BANK' | 'CREDIT_CARD' | 'SAVINGS'

export const accountTypeLabels: Record<AccountType, string> = {
  CASH: 'Nakit',
  BANK: 'Banka',
  CREDIT_CARD: 'Kredi kartı',
  SAVINGS: 'Birikim',
}

export const currencies = ['TRY', 'USD', 'EUR', 'GBP', 'CHF', 'JPY']

/** Amounts are decimal strings; never turn them into numbers. */
export interface Account {
  id: number
  name: string
  type: AccountType
  currency: string
  openingBalance: string
  archived: boolean
}

export interface NewAccount {
  name: string
  type: AccountType
  currency: string
  openingBalance: string
}

export const accountKeys = {
  all: ['accounts'] as const,
  balance: (id: number) => ['accounts', id, 'balance'] as const,
}

export const listAccounts = () => api<Account[]>('/accounts')

export const fetchBalance = (id: number) => api<{ balance: string }>(`/accounts/${id}/balance`)

export const createAccount = (account: NewAccount) =>
  api<Account>('/accounts', { method: 'POST', body: account })

/** The currency cannot change, so it is not sent. */
export const updateAccount = ({ id, name, type, openingBalance, archived }: Account) =>
  api<Account>(`/accounts/${id}`, {
    method: 'PUT',
    body: { name, type, openingBalance, archived },
  })

export const deleteAccount = (id: number) => api<void>(`/accounts/${id}`, { method: 'DELETE' })
