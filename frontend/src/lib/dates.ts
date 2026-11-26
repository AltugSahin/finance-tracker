import type { Language } from '../i18n'

const locales: Record<Language, string> = { tr: 'tr-TR', en: 'en-US' }

/** Shows an API date (yyyy-mm-dd) without letting a time zone move it to another day. */
export function formatDate(date: string, language: Language): string {
  return new Intl.DateTimeFormat(locales[language], {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

/** Today on this computer, as yyyy-mm-dd. */
export function today(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
