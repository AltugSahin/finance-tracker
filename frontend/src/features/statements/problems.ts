import { ApiError } from '../../api/client'
import type { MessageKey } from '../../i18n'
import { errorMessage } from '../../lib/errorMessage'
import { MAX_FILE_BYTES } from './statementsApi'

/** Checked before uploading, to spare the round trip. */
export function fileProblem(files: FileList | File[]): MessageKey | undefined {
  if (files.length !== 1) {
    return 'statements.file.onlyOne'
  }
  const [file] = Array.from(files)
  if (!/\.csv$/i.test(file.name)) {
    return 'statements.file.notCsv'
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'statements.file.tooLarge'
  }
  return file.size === 0 ? 'statements.file.empty' : undefined
}

const codes: Record<string, MessageKey> = {
  NO_HEADER_ROW: 'statements.errors.noHeader',
  UNREADABLE_FILE: 'statements.errors.unreadable',
  TOO_MANY_ROWS: 'statements.errors.tooManyRows',
  ACCOUNT_ARCHIVED: 'statements.errors.accountArchived',
}

/** Why the server rejected a preview or commit. */
export function uploadProblem(error: unknown): MessageKey {
  if (error instanceof ApiError) {
    if (error.status === 413) {
      return 'statements.file.tooLarge'
    }
    if (error.code && codes[error.code]) {
      return codes[error.code]
    }
    // Without a code, a conflict means the same rows were being imported at the same moment
    if (error.status === 409) {
      return 'statements.errors.concurrent'
    }
  }
  return errorMessage(error)
}
