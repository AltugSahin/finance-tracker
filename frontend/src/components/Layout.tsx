import { NavLink, Outlet, useLocation } from 'react-router'
import { tokenStore } from '../features/auth/tokenStore'
import { useCurrentUser } from '../features/auth/useSession'
import { ThemeSwitch } from '../theme/ThemeSwitch'
import { Button } from './ui/Button'

export function Layout() {
  const user = useCurrentUser()
  const { pathname } = useLocation()

  return (
    <div className="shell">
      <aside className="sidebar">
        <span className="brand">Finans Takip</span>
        <nav className="menu" aria-label="Ana menü">
          <NavLink to="/" end viewTransition>
            Genel bakış
          </NavLink>
        </nav>
        <div className="sidebar__footer">
          <span>{user.data?.email}</span>
          <ThemeSwitch />
          <Button variant="secondary" onClick={() => tokenStore.end('logout')}>
            Çıkış yap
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
