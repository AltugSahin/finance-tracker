import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/api'
import { EmptyState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { errorMessage } from '../auth/errorMessages'
import { useCurrentUser } from '../auth/useSession'

export function HomePage() {
  const user = useCurrentUser()
  const accounts = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api<{ id: number }[]>('/accounts'),
  })

  return (
    <>
      <h1>Hoş geldin{user.data ? `, ${user.data.displayName}` : ''}</h1>
      <div className="card">
        {accounts.isPending && <Skeleton />}
        {accounts.isError && (
          <p role="alert" className="form__error">
            {errorMessage(accounts.error)}
          </p>
        )}
        {accounts.data?.length === 0 && (
          <EmptyState title="Henüz hesabın yok">
            Hesap ekleme ekranı bir sonraki adımda geliyor.
          </EmptyState>
        )}
        {accounts.data && accounts.data.length > 0 && (
          <p>{accounts.data.length} hesabın var. Hesap ekranı bir sonraki adımda geliyor.</p>
        )}
      </div>
    </>
  )
}
