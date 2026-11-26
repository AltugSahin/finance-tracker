import { useState } from 'react'
import { applyTheme, saveTheme, storedTheme, type ThemeChoice } from './theme'

const options: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
]

export function ThemeSwitch() {
  const [choice, setChoice] = useState(storedTheme)

  function choose(next: ThemeChoice) {
    setChoice(next)
    saveTheme(next)
    applyTheme(next)
  }

  return (
    <fieldset className="theme-switch">
      <legend className="visually-hidden">Tema</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name="theme"
            className="visually-hidden"
            checked={choice === option.value}
            onChange={() => choose(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
