import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import { errorMessage } from '../../lib/errorMessage'
import { tokenStore } from './tokenStore'
import { useCurrentUser, useToken } from './useSession'

/** Pages that need a signed-in user. */
export function RequireAuth() {
  const { t } = useTranslation()
  const token = useToken()
  const user = useCurrentUser()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) {
      // After a deliberate logout the next user should not land on the previous one's page
      const from = tokenStore.endReason() === 'logout' ? undefined : location.pathname
      void navigate('/login', { replace: true, viewTransition: true, state: { from } })
    }
  }, [token, location.pathname, navigate])

  if (!token) {
    return null
  }
  if (user.data) {
    return <Outlet />
  }
  return (
    <main className="centered">
      <div className="card card--static">
        {user.isError ? (
          <>
            <p role="alert" className="form__error">
              {t(errorMessage(user.error))}
            </p>
            <Button onClick={() => void user.refetch()}>{t('common.retry')}</Button>{' '}
            <Button variant="secondary" onClick={() => tokenStore.end('logout')}>
              {t('menu.logout')}
            </Button>
          </>
        ) : (
          <Skeleton />
        )}
      </div>
    </main>
  )
}

/** Login and registration; a signed-in user is sent on to where they were heading. */
export function GuestOnly() {
  const token = useToken()
  const location = useLocation()
  const navigate = useNavigate()
  const from = (location.state as { from?: string } | null)?.from

  useEffect(() => {
    if (token) {
      void navigate(from ?? '/', { replace: true, viewTransition: true })
    }
  }, [token, from, navigate])

  return token ? null : <Outlet />
}
