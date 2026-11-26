import { NavLink, Outlet } from 'react-router'

export function Layout() {
  return (
    <>
      <header className="app-header">
        <NavLink to="/" className="brand">
          Finans Takip
        </NavLink>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}
