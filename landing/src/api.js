import config from './config'
import { readCsrfToken, CSRF_HEADER_NAME } from './utils/csrf.js'

/**
 * landing/src/api.js
 *
 * The landing's single HTTP entry point. Every network call in the app goes
 * through here — no page or hook calls `fetch` directly (see §12 of the
 * project conventions).
 *
 * The base URL
 *   `config.apiUrl` is the origin the browser uses to reach the API. In the
 *   same-origin mode this repo ships (`VITE_API_URL=/`) it resolves to an
 *   empty string, so every request goes to `/api/...` on the landing's own
 *   origin. A server-side hop carries it to the API — the Vite dev proxy in
 *   development, the Vercel rewrite in production. The browser never talks
 *   to the API cross-origin, which is what keeps the session cookie
 *   first-party.
 *
 * Credentials
 *   `credentials: 'include'` makes the browser send the session cookie. A
 *   same-origin request sends it anyway, but spelling it out keeps the
 *   intent explicit and survives a switch to a direct cross-origin call.
 *
 * CSRF
 *   Every mutating request carries the CSRF token in a header, read from
 *   the readable `grue_csrf` cookie. The server compares the header with
 *   the cookie and refuses the request if they do not match. See
 *   `utils/csrf.js`.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function request(endpoint, options = {}) {
  const { body, headers, ...rest } = options
  const method = (rest.method || 'GET').toUpperCase()

  const init = {
    ...rest,
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }

  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCsrfToken()
    if (csrfToken) init.headers[CSRF_HEADER_NAME] = csrfToken
  }

  if (body !== undefined && !(body instanceof FormData)) {
    init.body = JSON.stringify(body)
  }

  const response = await fetch(`${config.apiUrl}/api${endpoint}`, init)

  let data = null
  try {
    data = await response.json()
  } catch {
    // A non-JSON body (an HTML error page from a proxy, say) leaves `data`
    // null. The status check below still produces a useful message.
  }

  if (!response.ok) {
    const message =
      (data && (data.error || data.message)) || `Request failed (${response.status})`
    throw new ApiError(message, response.status, data)
  }

  return data
}

export const api = {
  get: (endpoint) => request(endpoint),
  post: (endpoint, body) => request(endpoint, { method: 'POST', body }),
  put: (endpoint, body) => request(endpoint, { method: 'PUT', body }),
  del: (endpoint) => request(endpoint, { method: 'DELETE' }),
}

export { ApiError }
