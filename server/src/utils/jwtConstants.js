/**
 * server/src/utils/jwtConstants.js
 *
 * The session window, kept in its own module so `config.js` and
 * `utils/authConstants.js` can both read it without importing each other.
 *
 * The window is ONE number used for both the JWT's `exp` and the cookie's
 * `maxAge`. A cookie that outlives its token would leave the client
 * presenting a credential the server has already rejected — the client
 * would think it was signed in while every request came back 401.
 */

export const JWT_EXPIRES_IN = '7d'
export const JWT_EXPIRES_IN_MS = 7 * 24 * 60 * 60 * 1000
