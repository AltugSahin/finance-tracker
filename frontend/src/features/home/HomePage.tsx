import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { accountKeys, listAccounts } from '../accounts/accountsApi'
import { useCurrentUser } from '../auth/useSession'

export function HomePage() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })

  return (
    <>
      <h1>
        {user.data ? t('home.welcomeName', { name: user.data.displayName }) : t('home.welcome')}
      </h1>
      {accounts.isError ? (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : (
        <div className="card">
          {accounts.isPending && <Skeleton />}
          {accounts.data?.length === 0 && (
            <EmptyState title={t('home.noAccounts')}>
              <Link to="/accounts" viewTransition>
                {t('home.addFirst')}
              </Link>
            </EmptyState>
          )}
          {accounts.data && accounts.data.length > 0 && (
            <p>
              {t('home.accountCount', { count: accounts.data.length })}{' '}
              <Link to="/accounts" viewTransition>
                {t('home.goToAccounts')}
              </Link>
            </p>
          )}
        </div>
      )}
    </>
  )
}
