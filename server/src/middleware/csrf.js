import crypto from 'node:crypto'
import config from '../config.js'
import { csrfCookieOptions } from '../utils/cookies.js'

/**
 * server/src/middleware/csrf.js
 *
 * CSRF protection via the double-submit-cookie pattern.
 *
 *   - The server sets a `grue_csrf` cookie that JavaScript CAN read.
 *   - The client copies that value into an `X-CSRF-Token` header on every
 *     mutating request.
 *   - This middleware requires the header and the cookie to match.
 *
 * Why double-submit and not a server-side token store?
 *
 *   - Stateless. No session store to operate, and no sticky-session
 *     requirement when the API scales out.
 *   - It mirrors the auth design. The session cookie is `httpOnly` — no
 *     injected script can read it — while the CSRF cookie is readable.
 *     That split is the whole point: an attacker who can read the CSRF
 *     cookie has already lost the game (they have XSS, and the session
 *     cookie is theirs too), while a cross-site attacker cannot read it
 *     at all, which is exactly what this check stops.
 *
 * What it defends against, given grue's shape:
 *   The landing and the API are the same origin to the browser, so the
 *   session cookie is `SameSite=Lax` and a cross-site POST would not carry
 *   it anyway. The double-submit is the second lock on the same door: it
 *   is what protects the day the landing starts calling the API
 *   cross-origin, and it is what covers a browser that treats
 *   `SameSite=Lax` more loosely than the spec requires.
 *
 * A token is issued on login and on register, and can be refreshed with
 * `GET /api/auth/csrf`. Rotation caps the blast radius of a leaked token:
 * the value is useless the moment the visitor signs in again.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Pre-auth flows. There is no session to ride yet, and the client has no
// CSRF token to send — the token is issued BY these routes, on success.
//
// Mounted at the app level rather than inside a router, so `req.originalUrl`
// carries the full path. Inside a sub-mounted router it would carry only
// the router-relative path, and these prefixes would never match.
const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
])

/**
 * Gates every mutating request behind a matching cookie + header.
 *
 * A mismatch answers 403 with no detail — the response must not tell an
 * attacker whether the cookie was missing, the header was missing, or the
 * two simply differed.
 */
export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next()

  const path = req.originalUrl.split('?')[0]
  if (CSRF_EXEMPT_PATHS.has(path)) return next()

  const cookieToken = req.cookies?.[config.csrf.cookieName]
  // The header is case-insensitive in HTTP; Express normalises to
  // lowercase on `req.headers`.
  const headerToken = req.headers['x-csrf-token']

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Invalid CSRF token' })
  }

  return next()
}

/**
 * Issues a fresh CSRF token: a new random value in a readable cookie.
 *
 * Returns the value as well, so a route can include it in the response
 * body for a client that would rather not read `document.cookie`.
 */
export const issueCsrfToken = (res) => {
  const token = crypto.randomBytes(32).toString('hex')
  res.cookie(config.csrf.cookieName, token, csrfCookieOptions())
  return token
}

export default { csrfProtection, issueCsrfToken }
