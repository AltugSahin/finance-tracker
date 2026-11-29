import { FilterX, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { currentLanguage } from '../../i18n'
import { formatDate } from '../../lib/dates'
import type { Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import type { Filters } from './filters'

interface ActiveFiltersProps {
  filters: Filters
  accounts: Account[] | undefined
  categories: Category[] | undefined
  onRemove: (changes: Partial<Filters>) => void
  onClear: () => void
}

/** One removable badge per filter in use, and a way to remove them all. */
export function ActiveFilters(props: ActiveFiltersProps) {
  const { filters, accounts, categories, onRemove, onClear } = props
  const { t } = useTranslation()
  const named = (label: string, value: string) => `${label}: ${value}`
  const nameOf = (id: string, list: { id: number; name: string }[] | undefined) =>
    list?.find((item) => String(item.id) === id)?.name ?? t('transactions.filters.unknown')
  const date = (value: string) => formatDate(value, currentLanguage())

  const active: [keyof Filters, string][] = []
  if (filters.q) {
    active.push(['q', named(t('transactions.filters.search'), filters.q)])
  }
  if (filters.from) {
    active.push(['from', named(t('transactions.filters.from'), date(filters.from))])
  }
  if (filters.to) {
    active.push(['to', named(t('transactions.filters.to'), date(filters.to))])
  }
  if (filters.type) {
    active.push([
      'type',
      named(t('transactions.filters.type'), t(`transactions.type.${filters.type}`)),
    ])
  }
  if (filters.account) {
    const name = nameOf(filters.account, accounts)
    active.push(['account', named(t('transactions.filters.account'), name)])
  }
  if (filters.category) {
    const name = nameOf(filters.category, categories)
    active.push(['category', named(t('transactions.filters.category'), name)])
  }
  // Set by following a link; it has no field, only this badge to see and remove it
  if (filters.rule) {
    active.push(['rule', t('transactions.filters.fromRule')])
  }
  if (active.length === 0) {
    return null
  }

  return (
    <div className="filters__active">
      {active.map(([key, text]) => (
        <button
          key={key}
          type="button"
          className="filter-chip"
          aria-label={t('transactions.filters.remove', { filter: text })}
          onClick={() => onRemove({ [key]: '' })}
        >
          <span>{text}</span>
          <X size={14} aria-hidden="true" />
        </button>
      ))}
      <Button variant="ghost" onClick={onClear}>
        <FilterX size={18} aria-hidden="true" />
        {t('transactions.filters.clear')}
      </Button>
    </div>
  )
}
