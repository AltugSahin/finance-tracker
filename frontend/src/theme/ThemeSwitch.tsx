import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyTheme, saveTheme, storedTheme, type ThemeChoice } from './theme'

const options: ThemeChoice[] = ['system', 'light', 'dark']

export function ThemeSwitch() {
  const { t } = useTranslation()
  const [choice, setChoice] = useState(storedTheme)

  function choose(next: ThemeChoice) {
    setChoice(next)
    saveTheme(next)
    applyTheme(next)
  }

  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">{t('theme.label')}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name="theme"
            className="visually-hidden"
            checked={choice === option}
            onChange={() => choose(option)}
          />
          <span>{t(`theme.${option}`)}</span>
        </label>
      ))}
    </fieldset>
  )
}
