import { useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { fetchCurrentUser } from './authApi'
import { tokenStore } from './tokenStore'

export function useToken() {
  return useSyncExternalStore(tokenStore.subscribe, tokenStore.get)
}

export function useCurrentUser() {
  const token = useToken()
  return useQuery({ queryKey: ['me'], queryFn: fetchCurrentUser, enabled: token !== null })
}
