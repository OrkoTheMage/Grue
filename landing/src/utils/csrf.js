/**
 * landing/src/utils/csrf.js
 *
 * The CSRF token the client sends back to the server.
 *
 * A DELIBERATE MIRROR of the server's cookie name (`server/src/config.js`
 * → `config.csrf.cookieName`). The trees never import each other — there
 * are no workspaces, and the server deploy is rooted at `server/` — so the
 * two copies are kept in lockstep by hand and compared by the server smoke,
 * which fails if they drift.
 *
 * Why a mirror at all, rather than the client discovering the name? The
 * server could hand the name back with the token (`GET /api/auth/csrf`
 * already returns the token), and that would be one less thing to keep in
 * step. It does not do that because the name is not a secret and it will
 * not change — the CSRF cookie's NAME is the one value in the whole scheme
 * that has to be agreed on in advance, and one agreed-on constant on each
 * side, checked by a smoke, is simpler than a negotiation.
 */

export const CSRF_COOKIE_NAME = 'grue_csrf'

export const CSRF_HEADER_NAME = 'X-CSRF-Token'

/**
 * The CSRF token, read out of `document.cookie` the way a browser reads
 * it — the cookie is deliberately NOT `httpOnly`, because the client has to
 * be able to echo it.
 *
 * Returns `null` when there is no cookie yet. The caller sends no header
 * in that case, and the server refuses the request — which is the correct
 * answer: a mutating request without a token is one the client did not
 * mean to make.
 */
export const readCsrfToken = () => {
  if (typeof document === 'undefined') return null

  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${CSRF_COOKIE_NAME}=([^;]*)`),
  )

  return match ? decodeURIComponent(match[1]) : null
}

export default { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, readCsrfToken }
