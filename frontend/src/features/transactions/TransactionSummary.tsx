import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Amount } from '../../components/ui/Amount'
import { fetchSummary, transactionKeys } from './transactionsApi'

/**
 * Count, income and expense of everything the filters match, not only of the page shown. Each
 * currency has its own figures; amounts of different currencies are never added together.
 */
export function TransactionSummary({ count, query }: { count: number; query: string }) {
  const { t } = useTranslation()
  const summary = useQuery({
    queryKey: transactionKeys.summary(query),
    queryFn: () => fetchSummary(query),
  })
  // A currency without any matching amount would only be noise
  const groups = (summary.data ?? []).filter(
    (group) => Number(group.income) !== 0 || Number(group.expense) !== 0,
  )

  return (
    <div className="summary" role="group" aria-label={t('transactions.summary.label')}>
      <strong>{t('transactions.pagination.total', { count })}</strong>
      {groups.map((group) => (
        <span key={group.currency} className="summary__group">
          {groups.length > 1 && <span className="badge">{group.currency}</span>}
          <span>
            {t('transactions.type.INCOME')}{' '}
            <Amount value={group.income} currency={group.currency} kind="income" />
          </span>
          <span>
            {t('transactions.type.EXPENSE')}{' '}
            <Amount value={group.expense} currency={group.currency} kind="expense" />
          </span>
        </span>
      ))}
    </div>
  )
}
