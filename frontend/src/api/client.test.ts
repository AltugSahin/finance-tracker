import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, createApiClient } from './client'

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchMock)

function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  )
}

function lastCall() {
  const [url, init] = fetchMock.mock.lastCall!
  return { url, init: init!, headers: init!.headers as Headers }
}

describe('api client', () => {
  afterEach(() => fetchMock.mockReset())

  it('sends the token, a JSON body and only the filled query parameters', async () => {
    respond(201, { id: 1 })
    const request = createApiClient({ getToken: () => 'abc' })

    const result = await request('/accounts', {
      method: 'POST',
      body: { name: 'Wallet' },
      query: { type: 'CASH', q: '', page: 0, from: undefined },
    })

    expect(result).toEqual({ id: 1 })
    expect(lastCall().url).toBe('/api/v1/accounts?type=CASH&page=0')
    expect(lastCall().headers.get('Authorization')).toBe('Bearer abc')
    expect(lastCall().headers.get('Content-Type')).toBe('application/json')
    expect(lastCall().init.body).toBe('{"name":"Wallet"}')
  })

  it('leaves the content type of multipart bodies to the browser', async () => {
    respond(200, {})
    const form = new FormData()

    await createApiClient()('/imports/preview', { method: 'POST', body: form })

    expect(lastCall().init.body).toBe(form)
    expect(lastCall().headers.has('Content-Type')).toBe(false)
    expect(lastCall().headers.has('Authorization')).toBe(false)
  })

  it('returns nothing for 204', async () => {
    respond(204)

    await expect(createApiClient()('/accounts/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('turns problem details into an ApiError', async () => {
    respond(409, { detail: 'Archived.', code: 'ACCOUNT_ARCHIVED' })

    const error = await createApiClient()('/transactions').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: 'Archived.', code: 'ACCOUNT_ARCHIVED' })
  })

  it('copes with errors that are not JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 502 }))

    await expect(createApiClient()('/accounts')).rejects.toMatchObject({
      status: 502,
      fieldErrors: [],
    })
  })

  it('reports a rejected token, but not a failed login', async () => {
    const onUnauthorized = vi.fn()

    respond(401, {})
    await createApiClient({ onUnauthorized })('/auth/login').catch(() => {})
    expect(onUnauthorized).not.toHaveBeenCalled()

    respond(401, {})
    await createApiClient({ onUnauthorized, getToken: () => 'old' })('/auth/me').catch(() => {})
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })
})
