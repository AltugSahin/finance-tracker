import { tokenStore } from '../features/auth/tokenStore'
import { createApiClient } from './client'

export const api = createApiClient({
  getToken: tokenStore.get,
  onUnauthorized: () => tokenStore.end('expired'),
})
