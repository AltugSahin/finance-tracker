import { api } from '../../api/api'
import type { TransactionType } from '../transactions/transactionsApi'

/** The server's limit for an uploaded statement. */
export const MAX_FILE_BYTES = 2 * 1024 * 1024

export const rowProblems = [
  'INVALID_DATE',
  'INVALID_AMOUNT',
  'TOO_MANY_DECIMALS',
  'AMOUNT_TOO_LARGE',
  'ZERO_AMOUNT',
  'MISSING_AMOUNT',
  'DEBIT_AND_CREDIT',
  'NEGATIVE_CREDIT',
] as const

export type RowProblem = (typeof rowProblems)[number]

export interface RowError {
  row: number
  code: RowProblem
}

export interface PreviewRow {
  row: number
  date: string
  type: TransactionType
  amount: string
  description: string | null
  /** Already in the account; committing skips it. */
  duplicate: boolean
}

export interface Preview {
  newCount: number
  duplicateCount: number
  rows: PreviewRow[]
  errors: RowError[]
}

export interface CommitResult {
  /** Null when there was nothing new. */
  batchId: number | null
  imported: number
  skipped: number
  errors: RowError[]
}

export interface Batch {
  id: number
  accountId: number
  fileName: string
  profile: string
  rowCount: number
  imported: number
  skipped: number
  createdAt: string
}

/** What is uploaded: the same for preview and commit. */
export interface Upload {
  file: File
  accountId: number
  profile: string
}

export const statementKeys = {
  profiles: ['imports', 'profiles'] as const,
  batches: ['imports', 'batches'] as const,
}

function form({ file, accountId, profile }: Upload) {
  const data = new FormData()
  data.set('file', file)
  data.set('accountId', String(accountId))
  data.set('profile', profile)
  return data
}

export const listProfiles = () => api<string[]>('/imports/profiles')

export const previewStatement = (upload: Upload) =>
  api<Preview>('/imports/preview', { method: 'POST', body: form(upload) })

export const commitStatement = (upload: Upload) =>
  api<CommitResult>('/imports/commit', { method: 'POST', body: form(upload) })

export const listBatches = () => api<Batch[]>('/imports')

export const undoBatch = (id: number) => api<void>(`/imports/${id}`, { method: 'DELETE' })
