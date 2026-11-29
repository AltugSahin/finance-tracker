import { useQueries, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../components/ui/PageHeader'
import { Link, useSearchParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { Tabs } from '../../components/ui/Tabs'
import { currentLanguage } from '../../i18n'
import { today } from '../../lib/dates'
import { sumAmounts } from '../../lib/decimal'
import { accountKeys, fetchBalance, listAccounts } from '../accounts/accountsApi'
import { useCurrentUser } from '../auth/useSession'
import { categoryKeys, listCategories } from '../categories/categoriesApi'
import { CategoryDonut } from './CategoryDonut'
import { KpiCards, type Kpi } from './KpiCards'
import { MonthlyChart } from './MonthlyChart'
import { fetchByCategory, fetchMonthly, monthRange, overviewKeys } from './overviewApi'
import { RecentTransactions } from './RecentTransactions'
import { useFirstLoadAnimation } from './useFirstLoadAnimation'

/** Turkish lira first, then alphabetically. */
function currencyOrder(a: string, b: string) {
  return Number(b === 'TRY') - Number(a === 'TRY') || a.localeCompare(b)
}

export function OverviewPage() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const { year, month, from, to } = monthRange(today())

  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: listCategories })
  const monthly = useQuery({
    queryKey: overviewKeys.monthly(year),
    queryFn: () => fetchMonthly(year),
  })
  const byCategory = useQuery({
    queryKey: overviewKeys.byCategory(from, to),
    queryFn: () => fetchByCategory(from, to),
  })

  // Everything below belongs to one currency; amounts of different currencies are never combined
  const currencies = [...new Set((accounts.data ?? []).map((a) => a.currency))].sort(currencyOrder)
  const requested = params.get('currency') ?? ''
  const currency = currencies.includes(requested) ? requested : currencies[0]
  const inCurrency = (accounts.data ?? []).filter((account) => account.currency === currency)
  // The total counts accounts still in use
  const open = inCurrency.filter((account) => !account.archived)
  const balances = useQueries({
    queries: open.map((account) => ({
      queryKey: accountKeys.balance(account.id),
      queryFn: () => fetchBalance(account.id),
    })),
  })

  const queries = [accounts, categories, monthly, byCategory, ...balances]
  const failed = queries.find((query) => query.isError)
  const ready = !failed && queries.every((query) => query.data !== undefined)
  const { animate, skip } = useFirstLoadAnimation(ready && currency !== undefined)

  const months = monthly.data?.find((report) => report.currency === currency)?.months ?? []
  const thisMonth = months.find((totals) => totals.month === month)
  const shares = byCategory.data?.find((report) => report.currency === currency)?.categories ?? []
  const hasYearData = months.some((m) => m.income !== '0.00' || m.expense !== '0.00')
  const monthLabel = new Intl.DateTimeFormat(currentLanguage() === 'en' ? 'en-US' : 'tr-TR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${from}T00:00:00Z`))

  function content() {
    const kpis: Kpi[] = [
      {
        id: 'balance',
        value: sumAmounts(balances.map((query) => query.data!.balance)),
        kind: 'balance',
      },
      { id: 'income', value: thisMonth?.income ?? '0.00', kind: 'income' },
      { id: 'expense', value: thisMonth?.expense ?? '0.00', kind: 'expense' },
      { id: 'net', value: thisMonth?.net ?? '0.00', kind: 'balance' },
    ]
    return (
      <>
        <KpiCards kpis={kpis} currency={currency} animate={animate} />
        <div className="charts">
          <section className="card" aria-labelledby="monthly-title">
            <h2 id="monthly-title">{t('overview.monthly', { year })}</h2>
            {hasYearData ? (
              <MonthlyChart
                key={currency}
                months={months}
                year={year}
                currency={currency}
                animate={animate}
              />
            ) : (
              <p className="muted">{t('overview.noYearData')}</p>
            )}
          </section>
          <section className="card" aria-labelledby="category-title">
            <h2 id="category-title">{t('overview.byCategory', { month: monthLabel })}</h2>
            {shares.length > 0 ? (
              <CategoryDonut
                key={currency}
                categories={shares}
                currency={currency}
                animate={animate}
              />
            ) : (
              <p className="muted">{t('overview.noExpenses')}</p>
            )}
          </section>
        </div>
        <RecentTransactions
          key={currency}
          accountIds={inCurrency.map((account) => account.id)}
          categories={categories.data!}
          currency={currency}
        />
      </>
    )
  }

  const body = ready ? (
    content()
  ) : (
    <div className="card card--static">
      <Skeleton lines={6} />
    </div>
  )

  return (
    <>
      <PageHeader
        title={
          user.data ? t('home.welcomeName', { name: user.data.displayName }) : t('home.welcome')
        }
        description={t('overview.description')}
      />
      {accounts.data?.length === 0 ? (
        <div className="card card--static">
          <EmptyState title={t('home.noAccounts')}>
            <Link to="/accounts" viewTransition>
              {t('home.addFirst')}
            </Link>
          </EmptyState>
        </div>
      ) : failed ? (
        <ErrorState
          error={failed.error}
          onRetry={() => queries.forEach((query) => void query.refetch())}
        />
      ) : currencies.length > 1 ? (
        <Tabs
          label={t('overview.currency')}
          tabs={currencies.map((code) => ({ value: code, label: code }))}
          selected={currency}
          onSelect={(code) => {
            skip()
            setParams({ currency: code }, { replace: true })
          }}
        >
          {body}
        </Tabs>
      ) : (
        body
      )}
    </>
  )
}
