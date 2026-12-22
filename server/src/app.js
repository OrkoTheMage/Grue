import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import config from './config.js'
import { csrfProtection } from './middleware/csrf.js'
import authRoutes from './routes/auth.js'
import statsRoutes from './routes/stats.js'
import secretsRoutes from './routes/secrets.js'
import jokeRoutes from './routes/joke.js'

/**
 * server/src/app.js
 *
 * The Express application: middleware, routes, error handling.
 *
 * This module builds the app and exports it WITHOUT listening and WITHOUT
 * touching MongoDB. That split is what lets the server smoke boot the real
 * app in-process against an ephemeral database (scripts/smoke-server.mjs)
 * instead of driving a running server over HTTP — the same routes, the same
 * middleware, the same error handler, no second deployment shape to keep
 * honest.
 *
 * src/index.js is the part that connects to Mongo and binds the port.
 */

const app = express()

// See the note in src/index.js. It is set HERE rather than there because
// the rate limiter and the CORS callback both read `req.ip`, and this is
// the module that owns them.
//
// `trust proxy` must be set before any middleware reads `req.ip` — Railway
// terminates TLS at the edge and forwards the real client IP via
// `X-Forwarded-For`. Value 1 trusts the first hop (Railway's proxy);
// anything higher trusts hops we do not control.
app.set('trust proxy', 1)

// ── Security headers ─────────────────────────────────────────────────────────
app.use(helmet())

// HSTS — force HTTPS for one year on the apex + every subdomain. Pairs with
// the `helmet()` defaults above to round out the transport-security story.
// Loaded as a separate middleware so a CSP directive can sit alongside it
// without churning the `helmet()` call.
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  next()
})

// ── CORS ─────────────────────────────────────────────────────────────────────
// The landing reaches the API through a server-side hop in production, so
// the browser's own request is same-origin and never carries an Origin
// header for this check to see. The allowlist still governs direct calls —
// curl, a native client, and the day the landing calls the API
// cross-origin.
//
// The origin callback allows a MISSING Origin header (no Origin at all) —
// that is curl, a native app, or a server-to-server call, none of which
// carry credentials a browser would.
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      if (config.allowedOrigins.includes(origin)) return callback(null, true)
      return callback(new Error(`CORS: Origin ${origin} not allowed`))
    },
    credentials: true,
  }),
)

// ── Body parsing ─────────────────────────────────────────────────────────────
// The limit is small because nothing here uploads anything: a JSON body
// bigger than this is a mistake or an attack.
app.use(express.json({ limit: '100kb' }))

// ── Cookies ──────────────────────────────────────────────────────────────────
// `cookie-parser` populates `req.cookies` from the Cookie header. It must
// run BEFORE the CSRF middleware (which reads the CSRF token from
// `req.cookies`) and before `authenticate` (which reads the JWT from
// `req.cookies`).
app.use(cookieParser())

// ── No-store on API responses ────────────────────────────────────────────────
// The API sits behind a CDN hop in production (the Vercel rewrite forwards
// `/api/*` to this server). A cached authenticated response would be served
// to the next visitor. `no-store` makes that impossible and is correct
// regardless of what sits in front of the server.
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

// ── CSRF ─────────────────────────────────────────────────────────────────────
// Mounted at the APP level, after cookie-parser and before the routes, so
// `req.originalUrl` carries the full path (`/api/auth/login`) and the check
// happens before any handler runs.
app.use(csrfProtection)

// ── Routes ───────────────────────────────────────────────────────────────────
// Every router is prefixed with `/api` and mounted in one place.
app.use('/api/auth', authRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api/secrets', secretsRoutes)
app.use('/api/joke', jokeRoutes)

// A cheap liveness probe that says nothing about the database.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'grue-api',
    env: config.env,
    version: '2.0.0',
  })
})

// ── 404 for unknown API routes ───────────────────────────────────────────────
// An unmatched path under /api is a client error, not an HTML page — the
// SPA fallback rewrite lives on the landing, not here.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// ── Error handler ────────────────────────────────────────────────────────────
// Known errors map to friendly messages; everything else is a generic 500
// that does NOT leak internals. The stack stays in the server log, never in
// the response.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)

  // The CORS callback rejects an unknown origin by calling back with an
  // Error. It is not a server fault — it is a refused request.
  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({ error: 'Origin not allowed' })
  }

  // Mongoose validation / cast / duplicate-key errors arrive here.
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Validation failed' })
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Malformed identifier' })
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Already exists' })
  }

  const status = err.status || err.statusCode || 500
  if (status >= 500) {
    console.error('[grue-api] unhandled error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }

  return res.status(status).json({ error: err.message || 'Request failed' })
})

export default app
