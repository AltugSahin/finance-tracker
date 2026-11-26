import { ApiError } from '../api/client'
import type { MessageKey } from '../i18n'

/** The message for failures that no form handles specifically. Server texts are never shown. */
export function errorMessage(error: unknown): MessageKey {
  if (!(error instanceof ApiError)) {
    return 'errors.unreachable'
  }
  return error.status >= 500 ? 'errors.server' : 'errors.request'
}
