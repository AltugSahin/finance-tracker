import { api } from '../../api/api'

export interface User {
  id: number
  email: string
  displayName: string
}

export interface Credentials {
  email: string
  password: string
}

export interface Registration extends Credentials {
  displayName: string
  /** Language of the default categories. */
  locale: 'tr' | 'en'
}

export async function login(credentials: Credentials): Promise<string> {
  const response = await api<{ accessToken: string }>('/auth/login', {
    method: 'POST',
    body: credentials,
    anonymous: true,
  })
  return response.accessToken
}

export function register(registration: Registration): Promise<User> {
  return api<User>('/auth/register', { method: 'POST', body: registration, anonymous: true })
}

export function fetchCurrentUser(): Promise<User> {
  return api<User>('/auth/me')
}
