import { NavLink, Outlet } from 'react-router'
import { ThemeSwitch } from '../theme/ThemeSwitch'

export function Layout() {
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
          <ThemeSwitch />
        </div>
      </aside>
      <main className="content page">
        <Outlet />
      </main>
    </div>
  )
}
