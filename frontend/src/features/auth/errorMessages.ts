import { ApiError } from '../../api/client'

/** A Turkish message for failures that no form handles specifically. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Sunucuya ulaşılamadı. Bağlantını kontrol et.'
  }
  if (error.status >= 500) {
    return 'Sunucuda bir sorun oluştu. Backend çalışıyor mu?'
  }
  return 'İstek tamamlanamadı. Bilgileri kontrol edip tekrar dene.'
}
