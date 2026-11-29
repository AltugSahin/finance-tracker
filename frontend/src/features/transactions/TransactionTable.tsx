import { AnimatePresence, domAnimation, LazyMotion, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useTranslation } from 'react-i18next'
import { Pencil, Trash2 } from 'lucide-react'
import { Amount } from '../../components/ui/Amount'
import { IconButton } from '../../components/ui/IconButton'
import { currentLanguage } from '../../i18n'
import { formatDate } from '../../lib/dates'
import { enterFrom, leaveTo, motionTokens, type RowChange } from '../../lib/listMotion'
import type { Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import type { SortOption } from './filters'
import type { Transaction } from './transactionsApi'

interface TransactionTableProps {
  items: Transaction[]
  /** Changes with filters, sorting and paging, which must not animate the rows. */
  listKey: string
  accounts: Account[]
  categories: Category[]
  sort: SortOption
  added?: number
  deleted?: number
  onSort: (sort: SortOption) => void
  onEdit: (transaction: Transaction) => void
  onDelete: (transaction: Transaction) => void
}

export function TransactionTable(props: TransactionTableProps) {
  const { items, listKey, accounts, categories, sort, onSort } = props
  const { t } = useTranslation()
  const change: RowChange = {
    added: props.added,
    deleted: props.deleted,
    reduced: Boolean(useReducedMotion()),
  }

  const sortable = (field: 'date' | 'amount', label: string, className?: string) => {
    const [active, direction] = sort.split(',')
    const current = active === field
    return (
      <th
        role="columnheader"
        className={className}
        aria-sort={current ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}
      >
        <button
          type="button"
          className="sort"
          onClick={() => onSort(`${field},${current && direction === 'desc' ? 'asc' : 'desc'}`)}
        >
          {label}
          <span aria-hidden="true">{current ? (direction === 'asc' ? ' ↑' : ' ↓') : ''}</span>
        </button>
      </th>
    )
  }

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Roles are explicit because the phone layout changes how the table is displayed */}
      <table role="table" className="transactions" aria-label={t('transactions.title')}>
        <thead role="rowgroup">
          <tr role="row">
            {sortable('date', t('transactions.date'))}
            <th role="columnheader" className="transactions__plain">
              {t('transactions.description')}
            </th>
            <th role="columnheader" className="transactions__plain">
              {t('transactions.category')}
            </th>
            <th role="columnheader" className="transactions__plain">
              {t('transactions.account')}
            </th>
            {sortable('amount', t('transactions.amount'), 'transactions__number')}
            <th role="columnheader" className="transactions__plain">
              <span className="visually-hidden">{t('transactions.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <AnimatePresence key={listKey} initial={false} custom={change}>
            {items.map((item, index) => {
              // Sorted by date, rows of one day form a block: the date is shown once
              const sameDay = sort.startsWith('date') && items[index - 1]?.date === item.date
              const account = accounts.find((candidate) => candidate.id === item.accountId)
              const category = categories.find((candidate) => candidate.id === item.categoryId)
              const name = item.description || t('transactions.noDescription')
              return (
                <m.tr
                  key={item.id}
                  role="row"
                  className={sameDay ? 'transactions__same-day' : undefined}
                  custom={change}
                  variants={{
                    shown: { opacity: 1, y: 0, scale: 1 },
                    // Read when the row leaves, with the latest "custom" of AnimatePresence
                    left: (latest: RowChange) => leaveTo(item.id, latest),
                  }}
                  initial={enterFrom(item.id, change)}
                  animate="shown"
                  exit="left"
                  transition={{ duration: motionTokens.panel, ease: motionTokens.enter }}
                >
                  <td role="cell" className="transactions__date">
                    <span>{formatDate(item.date, currentLanguage())}</span>
                  </td>
                  <td role="cell" className="transactions__description">
                    {name}
                  </td>
                  <td role="cell" className="transactions__category">
                    <span className="badge category-badge">
                      <span
                        className="dot"
                        style={{ background: category?.color ?? 'transparent' }}
                        aria-hidden="true"
                      />
                      {category?.name ?? t('transactions.uncategorized')}
                    </span>
                  </td>
                  <td role="cell" className="transactions__account">
                    {account?.name}
                  </td>
                  <td role="cell" className="transactions__number">
                    {account && (
                      <Amount
                        value={item.amount}
                        currency={account.currency}
                        kind={item.type === 'INCOME' ? 'income' : 'expense'}
                      />
                    )}
                  </td>
                  <td role="cell" className="transactions__actions">
                    <div className="actions actions--end">
                      <IconButton
                        icon={Pencil}
                        label={t('transactions.editOf', { name })}
                        tooltip={t('common.edit')}
                        onClick={() => props.onEdit(item)}
                      />
                      <IconButton
                        icon={Trash2}
                        danger
                        label={t('transactions.deleteOf', { name })}
                        tooltip={t('common.delete')}
                        onClick={() => props.onDelete(item)}
                      />
                    </div>
                  </td>
                </m.tr>
              )
            })}
          </AnimatePresence>
        </tbody>
      </table>
    </LazyMotion>
  )
}
