import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { compareNames } from '../../lib/compareNames'
import type { Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import { categoryOptions } from '../categories/categoryOptions'
import { hasInvalidRange, isFiltered, type Filters } from './filters'

export const SEARCH_DELAY_MS = 300

interface TransactionFiltersProps {
  filters: Filters
  accounts: Account[] | undefined
  categories: Category[] | undefined
  /** "replace" keeps typing out of the browser history. */
  onChange: (changes: Partial<Filters>, options?: { replace: boolean }) => void
  onClear: () => void
}

function SearchBox({ q, onSearch }: { q: string; onSearch: (q: string) => void }) {
  const { t } = useTranslation()
  const [text, setText] = useState(q)
  const [seen, setSeen] = useState(q)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The address changed some other way (back button, cleared filters): show that
  if (q !== seen) {
    setSeen(q)
    if (q !== text.trim()) {
      setText(q)
    }
  }
  // A pending search must not overwrite a newer address
  useEffect(() => () => clearTimeout(timer.current), [q])

  return (
    <TextField
      label={t('transactions.filters.search')}
      hint={t('transactions.filters.searchHint')}
      type="search"
      maxLength={100}
      value={text}
      onChange={(event) => {
        const next = event.target.value
        setText(next)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => onSearch(next.trim()), SEARCH_DELAY_MS)
      }}
    />
  )
}

export function TransactionFilters({
  filters,
  accounts,
  categories,
  onChange,
  onClear,
}: TransactionFiltersProps) {
  const { t } = useTranslation()
  const types = filters.type ? [filters.type] : (['EXPENSE', 'INCOME'] as const)
  // A shared link may name something that does not exist; never show "All" while filtering
  const missing = (id: string, list: { id: number }[] | undefined) =>
    id && list && !list.some((item) => String(item.id) === id) ? (
      <option value={id}>{t('transactions.filters.unknown')}</option>
    ) : null

  function changeType(type: Filters['type']) {
    const category = categories?.find((item) => String(item.id) === filters.category)
    const mismatch = type && category && category.type !== type
    onChange({ type, ...(mismatch ? { category: '' } : {}) })
  }

  return (
    <section className="card card--static filters" aria-label={t('transactions.filters.title')}>
      <SearchBox q={filters.q} onSearch={(q) => onChange({ q }, { replace: true })} />
      <TextField
        label={t('transactions.filters.from')}
        type="date"
        value={filters.from}
        onChange={(event) => onChange({ from: event.target.value })}
        error={hasInvalidRange(filters) ? t('transactions.filters.invalidRange') : undefined}
      />
      <TextField
        label={t('transactions.filters.to')}
        type="date"
        value={filters.to}
        onChange={(event) => onChange({ to: event.target.value })}
      />
      <SelectField
        label={t('transactions.filters.type')}
        value={filters.type}
        onChange={(event) => changeType(event.target.value as Filters['type'])}
      >
        <option value="">{t('transactions.filters.all')}</option>
        <option value="EXPENSE">{t('transactions.type.EXPENSE')}</option>
        <option value="INCOME">{t('transactions.type.INCOME')}</option>
      </SelectField>
      <SelectField
        label={t('transactions.filters.account')}
        value={filters.account}
        onChange={(event) => onChange({ account: event.target.value })}
      >
        <option value="">{t('transactions.filters.all')}</option>
        {[...(accounts ?? [])].sort(compareNames).map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
        {missing(filters.account, accounts)}
      </SelectField>
      <SelectField
        label={t('transactions.filters.category')}
        value={filters.category}
        onChange={(event) => onChange({ category: event.target.value })}
      >
        <option value="">{t('transactions.filters.all')}</option>
        {types.map((type) => (
          <optgroup key={type} label={t(`transactions.type.${type}`)}>
            {categoryOptions(categories ?? [], type).map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
        {missing(filters.category, categories)}
      </SelectField>
      {/* Set by following a link; it has no field, only this badge to see and remove it */}
      {filters.rule && (
        <div className="filters__rule">
          <span className="badge">{t('transactions.filters.fromRule')}</span>
          <Button
            variant="secondary"
            aria-label={t('transactions.filters.removeRule')}
            onClick={() => onChange({ rule: '' })}
          >
            ×
          </Button>
        </div>
      )}
      {isFiltered(filters) && (
        <Button variant="secondary" className="filters__clear" onClick={onClear}>
          {t('transactions.filters.clear')}
        </Button>
      )}
    </section>
  )
}
