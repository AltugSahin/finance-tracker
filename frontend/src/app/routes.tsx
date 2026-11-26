import type { RouteObject } from 'react-router'
import { Layout } from '../components/Layout'
import { GuestOnly, RequireAuth } from '../features/auth/guards'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { HomePage } from '../features/home/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'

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
    children: [{ path: '/', Component: Layout, children: [{ index: true, Component: HomePage }] }],
  },
  { path: '*', Component: NotFoundPage },
]
