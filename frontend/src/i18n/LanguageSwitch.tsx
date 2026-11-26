import { useTranslation } from 'react-i18next'
import { currentLanguage, languages, setLanguage } from '.'

export function LanguageSwitch() {
  const { t } = useTranslation()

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
