import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TransactionType } from './transactionsApi'

/** Expense or income. */
export function TypeToggle(props: {
  value: TransactionType
  onChange: (type: TransactionType) => void
}) {
  const { t } = useTranslation()
  const name = useId()

  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">{t('transactions.form.type')}</legend>
      {(['EXPENSE', 'INCOME'] as const).map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            className="visually-hidden"
            checked={props.value === option}
            onChange={() => props.onChange(option)}
          />
          <span>{t(`transactions.type.${option}`)}</span>
        </label>
      ))}
    </fieldset>
  )
}
