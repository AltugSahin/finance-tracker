/** A failed API call, carrying the fields of the backend's problem details. */
export class ApiError extends Error {
  readonly status: number
  /** Stable identifier such as ACCOUNT_ARCHIVED, for choosing a translated message. */
  readonly code?: string
  readonly fieldErrors: FieldError[]

  constructor(status: number, detail: string, code?: string, fieldErrors: FieldError[] = []) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export interface FieldError {
  field: string
  message: string
}

export interface ApiClientOptions {
  baseUrl?: string
  getToken?: () => string | null
  /** Called when a request that carried a token is rejected, for example because it expired. */
  onUnauthorized?: () => void
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** A FormData body is sent as multipart, anything else as JSON. */
  body?: unknown
  query?: Record<string, string | number | boolean | null | undefined>
  signal?: AbortSignal
  /** Send no token, for login and registration: the API rejects stale tokens even there. */
  anonymous?: boolean
}

export function createApiClient(options: ApiClientOptions = {}) {
  const { baseUrl = '/api/v1', getToken, onUnauthorized } = options

  return async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' })
    const token = init.anonymous ? null : getToken?.()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    let body: BodyInit | undefined
    if (init.body instanceof FormData) {
      // The browser adds the multipart boundary itself
      body = init.body
    } else if (init.body !== undefined) {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(init.body)
    }

    const response = await fetch(baseUrl + path + queryString(init.query), {
      method: init.method ?? 'GET',
      headers,
      body,
      signal: init.signal,
    })

    if (!response.ok) {
      if (response.status === 401 && token) {
        onUnauthorized?.()
      }
      throw await toApiError(response)
    }
    return (response.status === 204 ? undefined : await response.json()) as T
  }
}

function queryString(query: RequestOptions['query']): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

async function toApiError(response: Response): Promise<ApiError> {
  // Not every failure comes from the API: a proxy may answer with HTML or nothing
  const problem = await response.json().catch(() => null)
  return new ApiError(
    response.status,
    problem?.detail ?? `Request failed with status ${response.status}`,
    problem?.code,
    problem?.errors,
  )
}
