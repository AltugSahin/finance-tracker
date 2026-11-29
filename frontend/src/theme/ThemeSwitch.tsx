import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyTheme, saveTheme, storedTheme, type ThemeChoice } from './theme'

const options: ThemeChoice[] = ['system', 'light', 'dark']

/** "compact" is a single drop-down, for the sidebar. */
export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const [choice, setChoice] = useState(storedTheme)

  function choose(next: ThemeChoice) {
    setChoice(next)
    saveTheme(next)
    applyTheme(next)
  }

  if (compact) {
    return (
      <select
        className="mini-select"
        aria-label={t('theme.label')}
        value={choice}
        onChange={(event) => choose(event.target.value as ThemeChoice)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {t(`theme.${option}`)}
          </option>
        ))}
      </select>
    )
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
