import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation } from 'react-router'
import { tokenStore } from '../features/auth/tokenStore'
import { useCurrentUser } from '../features/auth/useSession'
import { LanguageSwitch } from '../i18n/LanguageSwitch'
import { ThemeSwitch } from '../theme/ThemeSwitch'
import { Brand } from './Brand'
import { Button } from './ui/Button'

export function Layout() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const { pathname } = useLocation()

  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="menu" aria-label={t('menu.label')}>
          <NavLink to="/" end viewTransition>
            {t('menu.overview')}
          </NavLink>
          <NavLink to="/transactions" viewTransition>
            {t('menu.transactions')}
          </NavLink>
          <NavLink to="/recurring" viewTransition>
            {t('menu.recurring')}
          </NavLink>
          <NavLink to="/accounts" viewTransition>
            {t('menu.accounts')}
          </NavLink>
          <NavLink to="/categories" viewTransition>
            {t('menu.categories')}
          </NavLink>
          <NavLink to="/import" viewTransition>
            {t('menu.statements')}
          </NavLink>
        </nav>
        <div className="sidebar__footer">
          <span>{user.data?.email}</span>
          <LanguageSwitch />
          <ThemeSwitch />
          <Button variant="secondary" onClick={() => tokenStore.end('logout')}>
            {t('menu.logout')}
          </Button>
        </div>
      </aside>
      {/* Remounting per route replays the CSS fallback transition */}
      <main key={pathname} className="content page">
        <Outlet />
      </main>
    </div>
  )
}
