import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'
import { tokenStore } from '../features/auth/tokenStore'

export function createQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        // Retrying cannot fix a client error
        retry: (failures, error) =>
          !(error instanceof ApiError && error.status < 500) && failures < 2,
      },
    },
  })

  // Cached data belongs to one session and must not be shown to the next
  let token = tokenStore.get()
  tokenStore.subscribe(() => {
    if (tokenStore.get() !== token) {
      token = tokenStore.get()
      client.clear()
    }
  })
  return client
}
