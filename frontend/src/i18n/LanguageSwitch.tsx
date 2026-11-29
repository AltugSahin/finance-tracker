import { useTranslation } from 'react-i18next'
import { currentLanguage, languages, setLanguage } from '.'

/** "compact" is a single drop-down, for the sidebar. */
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()

  if (compact) {
    return (
      <select
        className="mini-select"
        aria-label={t('language.label')}
        value={currentLanguage()}
        onChange={(event) => setLanguage(event.target.value as (typeof languages)[number]['code'])}
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} lang={language.code}>
            {language.name}
          </option>
        ))}
      </select>
    )
  }

  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">{t('language.label')}</legend>
      {languages.map((language) => (
        <label key={language.code}>
          <input
            type="radio"
            name="language"
            className="visually-hidden"
            checked={currentLanguage() === language.code}
            onChange={() => setLanguage(language.code)}
          />
          {/* Each language is named in itself */}
          <span lang={language.code}>{language.name}</span>
        </label>
      ))}
    </fieldset>
  )
}
