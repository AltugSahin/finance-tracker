import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { accountKeys, listAccounts } from '../accounts/accountsApi'
import { useCurrentUser } from '../auth/useSession'

export function HomePage() {
  const user = useCurrentUser()
  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })

  return (
    <>
      <h1>Hoş geldin{user.data ? `, ${user.data.displayName}` : ''}</h1>
      {accounts.isError ? (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : (
        <div className="card">
          {accounts.isPending && <Skeleton />}
          {accounts.data?.length === 0 && (
            <EmptyState title="Henüz hesabın yok">
              <Link to="/accounts" viewTransition>
                İlk hesabını ekle
              </Link>
            </EmptyState>
          )}
          {accounts.data && accounts.data.length > 0 && (
            <p>
              {accounts.data.length} hesabın var.{' '}
              <Link to="/accounts" viewTransition>
                Hesaplara git
              </Link>
            </p>
          )}
        </div>
      )}
    </>
  )
}
