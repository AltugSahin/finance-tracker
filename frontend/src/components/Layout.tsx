import {
  ArrowLeftRight,
  FileUp,
  LayoutDashboard,
  LogOut,
  Menu,
  Repeat,
  Tags,
  Wallet,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation } from 'react-router'
import { tokenStore } from '../features/auth/tokenStore'
import { useCurrentUser } from '../features/auth/useSession'
import { currentLanguage } from '../i18n'
import { LanguageSwitch } from '../i18n/LanguageSwitch'
import { ThemeSwitch } from '../theme/ThemeSwitch'
import { Brand } from './Brand'
import { IconButton } from './ui/IconButton'

const pages = [
  { to: '/', label: 'menu.overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'menu.transactions', icon: ArrowLeftRight },
  { to: '/recurring', label: 'menu.recurring', icon: Repeat },
  { to: '/accounts', label: 'menu.accounts', icon: Wallet },
  { to: '/categories', label: 'menu.categories', icon: Tags },
  { to: '/import', label: 'menu.statements', icon: FileUp },
] as const

export function Layout() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const { pathname } = useLocation()
  // On narrow screens the menu opens from the top; it belongs to the page it was opened on
  const [openOn, setOpenOn] = useState<string>()
  const open = openOn === pathname
  const close = () => setOpenOn(undefined)
  const initial = (user.data?.displayName || user.data?.email || '')
    .charAt(0)
    .toLocaleUpperCase(currentLanguage())

  return (
    <div className="shell">
      <aside className="sidebar" onKeyDown={(event) => event.key === 'Escape' && close()}>
        <div className="sidebar__top">
          <Brand />
          <button
            type="button"
            className="icon-button sidebar__toggle"
            aria-label={t(open ? 'menu.close' : 'menu.open')}
            aria-expanded={open}
            aria-controls="app-menu"
            onClick={() => setOpenOn(open ? undefined : pathname)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
        <div
          id="app-menu"
          className={open ? 'sidebar__panel sidebar__panel--open' : 'sidebar__panel'}
        >
          <nav className="menu" aria-label={t('menu.label')}>
            {pages.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} viewTransition onClick={close}>
                <Icon size={18} aria-hidden="true" />
                {t(label)}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__footer">
            <div className="user">
              <span className="user__avatar" aria-hidden="true">
                {initial}
              </span>
              <span className="user__email" title={user.data?.email}>
                {user.data?.email}
              </span>
              <IconButton
                icon={LogOut}
                label={t('menu.logout')}
                tooltip={t('menu.logout')}
                onClick={() => tokenStore.end('logout')}
              />
            </div>
            <div className="preferences">
              <LanguageSwitch compact />
              <ThemeSwitch compact />
            </div>
          </div>
        </div>
      </aside>
      {/* Remounting per route replays the CSS fallback transition */}
      <main key={pathname} className="content page">
        <Outlet />
      </main>
    </div>
  )
}
