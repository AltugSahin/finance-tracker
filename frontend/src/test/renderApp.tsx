import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '../app/queryClient'
import { routes } from '../app/routes'
import { ToastProvider } from '../components/ui/ToastProvider'
import { tokenStore } from '../features/auth/tokenStore'

type Reply = [status: number, body?: unknown]

/** Replies by "METHOD /path"; a function can answer from the request body. */
export type Replies = Record<string, Reply | ((body: unknown) => Reply)>

/** Replaces fetch with a fake API and records what was sent. */
export function fakeApi(replies: Replies) {
  const calls: { method: string; path: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const path = url.replace('/api/v1', '')
    // JSON is parsed; multipart forms are recorded as they are
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : (init?.body ?? undefined)
    calls.push({ method, path, body })

    // An exact path first, then the same path with any query string
    const reply = replies[`${method} ${path}`] ??
      replies[`${method} ${path.split('?')[0]}`] ?? [404]
    const [status, answer] = typeof reply === 'function' ? reply(body) : reply
    return new Response(answer === undefined ? null : JSON.stringify(answer), { status })
  })
  const sent = (method: string, path: string) =>
    calls.filter((call) => call.method === method && call.path === path).map((call) => call.body)
  return { sent }
}

export const signedInUser = { id: 1, email: 'deneme@example.com', displayName: 'Deneme' }

export function renderSignedIn(path: string, replies: Replies) {
  tokenStore.start('token')
  const all: Replies = { 'GET /auth/me': [200, signedInUser], ...replies }
  const api = fakeApi(all)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  )
  // Changing "replies" changes what the fake API answers from now on
  return { api, replies: all, router }
}
