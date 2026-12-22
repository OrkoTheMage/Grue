import config from '../config.js'

/**
 * server/src/utils/cookies.js
 *
 * Every cookie this API sets, and the options used to clear it.
 *
 * The set options and the clear options live in ONE file, side by side, on
 * purpose. A cookie is only cleared if the browser can match it — the
 * match is on the (name, path, domain) tuple — so a clear that carries
 * different attributes from the set leaves the cookie alive. premier-tax
 * shipped that bug once: a logout that cleared the CSRF cookie with a
 * `Domain=` the original set did not have left the cookie in the jar.
 * Keeping both halves of the pair in one place is the cheap way to make
 * that class of bug impossible.
 *
 * Why `path: '/'`
 *   The CSRF cookie has to be readable by the SPA through `document.cookie`
 *   on ANY route — the CLI lives at `/`, the project pages at `/<slug>`,
 *   the resume at `/resume`. A cookie scoped to `/api/` would be invisible
 *   to `document.cookie` on every one of those, and the client would have
 *   no way to echo it in the `X-CSRF-Token` header. premier-tax works
 *   around that by keeping the value in a module-level variable; grue does
 *   not need that machinery, and reading the cookie directly is one fewer
 *   thing to keep in sync.
 *
 * Why `sameSite: 'lax'`
 *   The landing and the API are the SAME origin as far as the browser is
 *   concerned — the landing calls `/api/*` on itself and a server-side hop
 *   (the Vite dev proxy, the Vercel rewrite) carries the request to the
 *   API. A first-party cookie needs no `SameSite=None`, so no
 *   third-party-cookie exposure, which is what lets the cookie survive
 *   Safari's ITP.
 *
 *   The same reasoning holds once the landing moves to `grue.sh` and the
 *   API to `api.grue.sh`: the browser still only ever talks to `grue.sh`.
 *
 * Why the CSRF cookie carries the JWT's lifetime
 *   The JWT cookie is `maxAge`-bearing (a week) and the CSRF cookie is
 *   session-scoped by default — that mismatch is a bug waiting to happen:
 *   the browser closes, the JWT cookie survives, the CSRF cookie does not,
 *   and the client's first mutating request after reopening the site comes
 *   back 403 with nothing to explain it. Giving the CSRF cookie the same
 *   `maxAge` means the two travel together — one present, both present.
 */

export const authCookieOptions = () => ({
  path: '/',
  sameSite: 'lax',
  secure: config.isProduction,
  httpOnly: true,
  maxAge: config.jwt.expiresInMs,
})

export const csrfCookieOptions = () => ({
  path: '/',
  sameSite: 'lax',
  secure: config.isProduction,
  httpOnly: false,
  maxAge: config.jwt.expiresInMs,
})

/**
 * The attributes `res.clearCookie` needs. Express turns these into an
 * expiring `Set-Cookie`; the browser matches the outgoing cookie on
 * (name, path, domain), so these MUST agree with the set options above.
 */
export const clearCookieOptions = () => ({
  path: '/',
  sameSite: 'lax',
  secure: config.isProduction,
})
