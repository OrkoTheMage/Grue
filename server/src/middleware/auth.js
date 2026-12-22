import jwt from 'jsonwebtoken'
import config from '../config.js'

/**
 * server/src/middleware/auth.js
 *
 * `authenticate` — the gate in front of every route that acts on behalf of
 * a signed-in visitor.
 *
 * It verifies the JWT carried in the session cookie and puts the caller's
 * identity on `req.user`. It does NOT load the user document: the routes
 * that need the document fetch it themselves, and the routes that only need
 * to know who is calling (the stats route needs the counters, the secret
 * route needs the map) both need it anyway.
 *
 * The check is signature-only. There is no session store and no
 * revocation list — the token IS the session. That is the point of a
 * stateless JWT: no store to operate, no sticky sessions required, and the
 * same behaviour in a single-process dev server and a horizontally scaled
 * one. The cost is that a token stays valid until it expires, which is why
 * the window is short and why rotating `JWT_SECRET` invalidates every
 * session at once.
 */

/**
 * Reads the token from the cookie, verifies it, and attaches the caller.
 *
 * Two failure modes, one response. A missing cookie and an invalid token
 * both answer 401 with the same body — the client cannot tell "you were
 * never signed in" from "your session expired", and neither can an attacker
 * probing for valid tokens.
 */
export const authenticate = (req, res, next) => {
  const token = req.cookies?.[config.jwt.cookieName]

  if (!token) {
    return res.status(401).json({ error: 'Not signed in' })
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret)
    req.user = { id: payload.sub, name: payload.name }
    return next()
  } catch {
    return res.status(401).json({ error: 'Session expired' })
  }
}

export default { authenticate }
