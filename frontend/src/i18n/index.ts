import i18n, { type ParseKeys } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './en'
import { tr } from './tr'

export const languages = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English' },
] as const

export type Language = (typeof languages)[number]['code']

/** A translation key; keep these in state instead of translated text. */
export type MessageKey = ParseKeys

const STORAGE_KEY = 'language'

function storedLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr'
  } catch {
    return 'tr'
  }
}

export function currentLanguage(): Language {
  return i18n.language === 'en' ? 'en' : 'tr'
}

function reflectInDocument() {
  document.documentElement.lang = currentLanguage()
  document.title = i18n.t('app.name')
}

void i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: storedLanguage(),
  fallbackLng: 'tr',
  // The texts are bundled, so there is nothing to wait for
  initAsync: false,
  // React escapes output itself
  interpolation: { escapeValue: false },
})
reflectInDocument()
i18n.on('languageChanged', reflectInDocument)

export function setLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Storage may be unavailable; the choice then lasts until reload
  }
  void i18n.changeLanguage(language)
}

export default i18n
