import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Amount } from '../../components/ui/Amount'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { currentLanguage } from '../../i18n'
import { formatDate } from '../../lib/dates'
import type { Category } from '../categories/categoriesApi'
import { fetchRecent, overviewKeys } from './overviewApi'

export function RecentTransactions(props: {
  accountIds: number[]
  categories: Category[]
  currency: string
}) {
  const { accountIds, categories, currency } = props
  const { t } = useTranslation()
  const recent = useQuery({
    queryKey: overviewKeys.recent(accountIds),
    queryFn: () => fetchRecent(accountIds),
  })

  if (recent.isError) {
    return <ErrorState error={recent.error} onRetry={() => void recent.refetch()} />
  }

  return (
    <section className="card" aria-labelledby="recent-title">
      <h2 id="recent-title">{t('overview.recent')}</h2>
      {recent.isPending && <Skeleton lines={5} />}
      {recent.data?.length === 0 && <p className="muted">{t('transactions.empty')}</p>}
      {recent.data && recent.data.length > 0 && (
        <ul className="recent">
          {recent.data.map((item) => {
            const category = categories.find((candidate) => candidate.id === item.categoryId)
            return (
              <li key={item.id}>
                <span className="recent__name">
                  {item.description || t('transactions.noDescription')}
                </span>
                <span className="muted">
                  {formatDate(item.date, currentLanguage())} ·{' '}
                  {category?.name ?? t('transactions.uncategorized')}
                </span>
                <Amount
                  value={item.amount}
                  currency={currency}
                  kind={item.type === 'INCOME' ? 'income' : 'expense'}
                />
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/transactions" viewTransition>
        {t('overview.allTransactions')}
      </Link>
    </section>
  )
}
