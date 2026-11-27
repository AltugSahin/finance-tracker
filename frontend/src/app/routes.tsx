import type { RouteObject } from 'react-router'
import { Layout } from '../components/Layout'
import { GuestOnly, RequireAuth } from '../features/auth/guards'
import { AccountsPage } from '../features/accounts/AccountsPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { ImportPage } from '../features/statements/ImportPage'
import { CategoriesPage } from '../features/categories/CategoriesPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { LazyOverviewPage, LazyRecurringPage, LazyTransactionsPage } from './pages'

export const routes: RouteObject[] = [
  {
    Component: GuestOnly,
    children: [
      { path: '/login', Component: LoginPage },
      { path: '/register', Component: RegisterPage },
    ],
  },
  {
    Component: RequireAuth,
    children: [
      {
        path: '/',
        Component: Layout,
        children: [
          { index: true, Component: LazyOverviewPage },
          { path: 'transactions', Component: LazyTransactionsPage },
          { path: 'accounts', Component: AccountsPage },
          { path: 'categories', Component: CategoriesPage },
          { path: 'recurring', Component: LazyRecurringPage },
          { path: 'import', Component: ImportPage },
        ],
      },
    ],
  },
  { path: '*', Component: NotFoundPage },
]
