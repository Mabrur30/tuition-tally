const TOKEN_KEY = 'tuitiontally-token'
const UNAUTHORIZED_EVENT = 'tuitiontally:unauthorized'
const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

let tokenInMemory = null

export function getAuthToken() {
  if (tokenInMemory) {
    return tokenInMemory
  }

  tokenInMemory = sessionStorage.getItem(TOKEN_KEY)
  return tokenInMemory
}

export function setAuthToken(token) {
  tokenInMemory = token
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token)
  } else {
    sessionStorage.removeItem(TOKEN_KEY)
  }
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers ?? {})
  const token = getAuthToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })
  if (response.status === 401) {
    setAuthToken(null)
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }

  const isJson = response.headers.get('content-type')?.includes('json')
  const result =
    response.status === 204 || !isJson ? null : await response.json()

  if (!response.ok) {
    const error = new Error(
      result?.error ?? 'The request could not be completed.',
    )
    error.status = response.status
    throw error
  }

  return result
}

export { UNAUTHORIZED_EVENT }
