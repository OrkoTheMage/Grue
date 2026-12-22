import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import config from '../config.js'
import { User } from '../models/User.js'
import { authenticate } from '../middleware/auth.js'
import { issueCsrfToken } from '../middleware/csrf.js'
import {
  authCookieOptions,
  csrfCookieOptions,
  clearCookieOptions,
} from '../utils/cookies.js'
import {
  nameValidator,
  passwordValidator,
  validate,
} from '../utils/validation.js'
import { LOGIN_RATE_LIMIT, REGISTER_RATE_LIMIT } from '../utils/authConstants.js'

/**
 * server/src/routes/auth.js
 *
 * The account routes: register, login, logout, "who am I", and a CSRF
 * token refresh.
 *
 * Mounted at `/api/auth` from src/app.js.
 *
 * The session is a JWT in an httpOnly cookie. There is no token in the
 * response body and nothing for the client to store: the cookie is set by
 * the server, sent automatically on every later request, and unreadable by
 * any script on the page. The client learns WHO it is from
 * `GET /api/auth/me`, not from a value it kept.
 */

const router = Router()

// bcrypt cost. 10 is the standard default: slow enough to make an offline
// crack expensive, fast enough that a login does not feel slow.
const BCRYPT_ROUNDS = 10

/**
 * A valid bcrypt hash of a random string, used to equalise the time a
 * login takes whether or not the account exists.
 *
 * Without it, a login for a name that does not exist skips the hash
 * comparison and returns noticeably faster than one for a name that does —
 * which is enough to enumerate every account on the site. Comparing
 * against a throwaway hash costs the same work either way.
 */
const DUMMY_HASH = '$2a$10$Hdo98hVvhu6syY2LqZ0VB.cEcj0ang/ZYV2GPOXPZp.1r1hcA/zza'

// ── Rate limiters ────────────────────────────────────────────────────────────
// Keyed by IP. `trust proxy` is set to 1 in src/app.js so the key is the
// real client IP rather than Railway's load balancer — without it every
// visitor would share one bucket and a single busy person would throttle
// everybody.
const loginLimiter = rateLimit({
  windowMs: LOGIN_RATE_LIMIT.windowMs,
  limit: LOGIN_RATE_LIMIT.limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again later.' },
})

const registerLimiter = rateLimit({
  windowMs: REGISTER_RATE_LIMIT.windowMs,
  limit: REGISTER_RATE_LIMIT.limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many accounts created from this address. Try again later.' },
})

/**
 * Issues the session: the JWT cookie and a fresh CSRF token.
 *
 * The token carries the user's id as `sub` and their name. The name is
 * carried so the client can render the prompt without a second round trip;
 * the id is what every route that touches data actually uses.
 */
const issueSession = (res, user) => {
  const token = jwt.sign(
    { sub: user._id.toString(), name: user.name },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn },
  )
  res.cookie(config.jwt.cookieName, token, authCookieOptions())
  issueCsrfToken(res)
}

// ── POST /api/auth/register ──────────────────────────────────────────────────
router.post(
  '/register',
  registerLimiter,
  nameValidator,
  passwordValidator,
  validate,
  async (req, res, next) => {
    const { name, password } = req.body

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

    try {
      const user = await User.create({ name, passwordHash })
      issueSession(res, user)
      return res.status(201).json({ user: { name: user.name } })
    } catch (err) {
      // The unique index on `name` is the real guard against two accounts
      // with the same name; the pre-check below only exists to answer the
      // common case without waiting for a round trip. This catches the
      // race between the two.
      if (err.code === 11000) {
        return res.status(409).json({ error: 'That name is already taken' })
      }
      return next(err)
    }
  },
)

// ── POST /api/auth/login ─────────────────────────────────────────────────────
router.post(
  '/login',
  loginLimiter,
  nameValidator,
  passwordValidator,
  validate,
  async (req, res, next) => {
    const { name, password } = req.body

    const user = await User.findOne({ name })
    const matches = await bcrypt.compare(
      password,
      user ? user.passwordHash : DUMMY_HASH,
    )

    // One message for both "no such account" and "wrong password" — the
    // response must not tell a caller which of the two it was.
    if (!user || !matches) {
      return res.status(401).json({
        error: 'No matching username and password found.',
      })
    }

    issueSession(res, user)
    return res.status(200).json({ user: { name: user.name } })
  },
)

// ── POST /api/auth/logout ────────────────────────────────────────────────────
// Authenticated, so a stranger cannot log a signed-in visitor out. The
// CSRF middleware still applies — it is a mutating request.
router.post('/logout', authenticate, (req, res) => {
  res.clearCookie(config.jwt.cookieName, clearCookieOptions())
  res.clearCookie(config.csrf.cookieName, clearCookieOptions())
  res.status(204).end()
})

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
// "Who am I?" — the client calls this on boot to find out whether a
// session is still alive and who it belongs to.
//
// The session cookie outlives a browser restart, so this is how a client
// that was closed and reopened discovers it is still signed in.
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('name')
    if (!user) {
      // The token is valid but the account is gone. Clearing the cookie
      // stops the client retrying with a credential that can never work.
      res.clearCookie(config.jwt.cookieName, clearCookieOptions())
      return res.status(401).json({ error: 'Not signed in' })
    }
    return res.status(200).json({ user: { name: user.name } })
  } catch (err) {
    return next(err)
  }
})

// ── GET /api/auth/csrf ───────────────────────────────────────────────────────
// Issues a fresh CSRF token and returns it.
//
// The client calls this on boot. The CSRF cookie shares the session
// cookie's lifetime, so in practice the cookie is already there — but a
// client that cleared its cookies, or that is talking to a server which
// rotated the secret, needs a way to get a token without signing in
// again. Returning the value in the body as well as setting the cookie
// means the client can use whichever it prefers.
router.get('/csrf', (req, res) => {
  const csrfToken = issueCsrfToken(res)
  res.status(200).json({ csrfToken })
})

export default router
