import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import config from './config.js'

/**
 * server/src/index.js
 *
 * The API's bootstrap: middleware, route mounting, listen.
 *
 * The middleware order below is load-bearing, not incidental:
 *
 *   1. `trust proxy` — Railway terminates TLS at the edge and forwards the
 *      original client IP via `X-Forwarded-For`. Without this, every
 *      rate-limit decision would key on Railway's load-balancer IP instead
 *      of the client's, and the limiter would throttle everyone at once.
 *      Value 1 trusts the first hop (Railway's proxy); anything higher
 *      trusts hops we do not control.
 *
 *   2. `helmet` — security headers, before anything can produce a response.
 *
 *   3. CORS — before the routes, so a rejected origin never reaches a
 *      handler.
 *
 *   4. `express.json` — body parsing, before the routes read `req.body`.
 *
 *   5. `cookie-parser` — populates `req.cookies`. Must run BEFORE the CSRF
 *      middleware (which reads the CSRF token from `req.cookies`) and before
 *      `authenticate` (which reads the JWT from `req.cookies`).
 *
 * The route table itself arrives in phase 2. Phase 1 mounts a single
 * `/api/health` route so the middleware chain, the CORS allowlist and the
 * no-store policy are all exercised end to end.
 */

const app = express()

// See note 1 above.
app.set('trust proxy', 1)

// ── Security headers ─────────────────────────────────────────────────────────
app.use(helmet())

// HSTS — force HTTPS for one year on the apex + every subdomain. Pairs with
// the `helmet()` defaults above to round out the transport-security story.
// Loaded as a separate middleware so a CSP directive can sit alongside it
// without churning the `helmet()` call.
app.use((req, res, next) => {
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains',
  )
  next()
})

// ── CORS ─────────────────────────────────────────────────────────────────────
// The landing reaches the API through a server-side hop in production, so the
// browser's own request is same-origin and never carries an Origin header
// the CORS check would see. This allowlist still governs direct calls —
// curl, a native client, and the day the landing calls the API cross-origin.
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
app.use(express.json({ limit: '100kb' }))

// ── Cookies ──────────────────────────────────────────────────────────────────
// `cookie-parser` only parses the cookie envelope so we can read the keys;
// signing the JWT is not its job.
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

// ── Routes ───────────────────────────────────────────────────────────────────
// The full route table (auth, stats, secrets) lands in phase 2.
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
  // eslint-disable-next-line no-unused-vars
  if (res.headersSent) return next(err)

  const isCorsError = err.message && err.message.startsWith('CORS:')

  if (isCorsError) {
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

// ── Listen ───────────────────────────────────────────────────────────────────
app.listen(config.port, () => {
  console.log(
    `[grue-api] listening on port ${config.port} (${config.env}) — ` +
      `landing ${config.landingUrl}, api ${config.apiUrl}`,
  )
})
