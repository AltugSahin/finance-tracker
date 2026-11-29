import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/ui/ToastProvider'
import { tokenStore } from '../features/auth/tokenStore'
import { createQueryClient } from './queryClient'
import { routes } from './routes'

const user = { id: 1, email: 'deneme@example.com', displayName: 'Deneme' }

type Reply = [status: number, body?: unknown]
/** Replies by "METHOD /path"; a test overrides what it needs. */
let replies: Record<string, Reply>
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const [status, body] = replies[`${init?.method ?? 'GET'} ${url.replace('/api/v1', '')}`] ?? [404]
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
})
vi.stubGlobal('fetch', fetchMock)

function callsTo(path: string) {
  return fetchMock.mock.calls.filter(([url]) => url === `/api/v1${path}`)
}

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return router
}

const heading = (name: string) => screen.findByRole('heading', { name })

async function fillLogin(password = 'correct-password') {
  await userEvent.type(screen.getByLabelText('E-posta'), user.email)
  await userEvent.type(screen.getByLabelText('Şifre'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
}

beforeEach(() => {
  tokenStore.end('logout')
  localStorage.clear()
  fetchMock.mockClear()
  replies = {
    'POST /auth/login': [200, { accessToken: 'new-token' }],
    'POST /auth/register': [201, user],
    'GET /auth/me': [200, user],
    'GET /accounts': [200, []],
  }
})

describe('login', () => {
  it('sends a visitor to login and back to the page they wanted', async () => {
    const router = open('/')

    expect(await heading('Giriş yap')).toBeInTheDocument()
    await fillLogin()

    expect(await heading('Hoş geldin, Deneme')).toBeInTheDocument()
    expect(await screen.findByText('Henüz hesabın yok')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(localStorage.getItem('accessToken')).toBe('new-token')
  })

  it('explains wrong credentials and stays on the form', async () => {
    replies['POST /auth/login'] = [401, { detail: 'Invalid email or password.' }]
    open('/login')

    await fillLogin('wrong-password')

    expect(await screen.findByRole('alert')).toHaveTextContent('E-posta veya şifre hatalı.')
  })

  it('validates before calling the server', async () => {
    open('/login')

    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))

    expect(screen.getByText('E-postanı gir.')).toBeInTheDocument()
    expect(screen.getByText('Şifreni gir.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('redirects a signed-in user away from the form', async () => {
    tokenStore.start('token')
    const router = open('/login')

    expect(await heading('Hoş geldin, Deneme')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('session', () => {
  it('returns to login when the token has expired, and does not send it again', async () => {
    tokenStore.start('old-token')
    replies['GET /auth/me'] = [401, {}]
    open('/')

    expect(await screen.findByText(/Oturumunun süresi doldu/)).toBeInTheDocument()
    expect(localStorage.getItem('accessToken')).toBeNull()

    replies['GET /auth/me'] = [200, user]
    await fillLogin()
    const [, init] = callsTo('/auth/login')[0]
    expect((init!.headers as Headers).has('Authorization')).toBe(false)
  })

  it('logs out', async () => {
    tokenStore.start('token')
    open('/')

    await userEvent.click(await screen.findByRole('button', { name: 'Çıkış yap' }))

    expect(await heading('Giriş yap')).toBeInTheDocument()
    expect(localStorage.getItem('accessToken')).toBeNull()
    expect(screen.queryByText(/süresi doldu/)).not.toBeInTheDocument()
  })

  it('shows who is signed in, with the avatar letter and compact choices', async () => {
    tokenStore.start('token')
    open('/')

    const email = await screen.findByTitle(user.email)
    expect(email).toHaveTextContent(user.email)
    expect(email.previousElementSibling).toHaveTextContent('D')
    expect(screen.getByRole('combobox', { name: 'Dil' })).toHaveValue('tr')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tema' }), 'Koyu')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tema' }), 'Sistem')
  })

  it('opens the narrow screen menu and closes it again', async () => {
    tokenStore.start('token')
    open('/')

    const toggle = await screen.findByRole('button', { name: 'Menüyü aç' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Menüyü kapat' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await userEvent.keyboard('{Escape}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(toggle)
    await userEvent.click(screen.getByRole('link', { name: 'Hesaplar' }))
    expect(await screen.findByRole('button', { name: 'Menüyü aç' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('offers a retry when the server fails', async () => {
    tokenStore.start('token')
    replies['GET /auth/me'] = [400, {}]
    open('/')

    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })
    replies['GET /auth/me'] = [200, user]
    await userEvent.click(retry)

    expect(await heading('Hoş geldin, Deneme')).toBeInTheDocument()
  })
})

describe('registration', () => {
  async function fill() {
    await userEvent.type(screen.getByLabelText('Ad'), 'Deneme')
    await userEvent.type(screen.getByLabelText('E-posta'), user.email)
    await userEvent.type(screen.getByLabelText('Şifre'), 'correct-password')
  }

  it('creates the account with Turkish categories by default and signs in', async () => {
    open('/register')

    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))

    expect(await heading('Hoş geldin, Deneme')).toBeInTheDocument()
    expect(screen.getByText('Hesabın oluşturuldu.')).toBeInTheDocument()
    expect(JSON.parse(callsTo('/auth/register')[0][1]!.body as string)).toMatchObject({
      displayName: 'Deneme',
      email: user.email,
      locale: 'tr',
    })
  })

  it('can ask for English categories', async () => {
    open('/register')

    await fill()
    await userEvent.selectOptions(screen.getByLabelText('Kategori dili'), 'English')
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))

    await heading('Hoş geldin, Deneme')
    expect(JSON.parse(callsTo('/auth/register')[0][1]!.body as string).locale).toBe('en')
  })

  it('marks an email that is already registered', async () => {
    replies['POST /auth/register'] = [409, { detail: 'Email is already registered.' }]
    open('/register')

    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))

    expect(await screen.findByText('Bu e-posta zaten kayıtlı.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-posta')).toHaveAttribute('aria-invalid', 'true')
  })

  it('rejects a short password and one over 72 bytes', async () => {
    open('/register')
    const password = screen.getByLabelText('Şifre')

    await userEvent.type(password, 'kisa')
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))
    expect(screen.getByText('Şifre en az 8 karakter olmalı.')).toBeInTheDocument()

    await userEvent.clear(password)
    await userEvent.type(password, 'ş'.repeat(37))
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))
    expect(screen.getByText('Şifre çok uzun.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('unknown addresses', () => {
  it('shows a not found page with a way back', async () => {
    open('/nowhere')
    expect(await heading('Sayfa bulunamadı')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Ana sayfaya dön' }))

    expect(await heading('Giriş yap')).toBeInTheDocument()
  })
})
