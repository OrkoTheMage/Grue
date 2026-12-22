import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * server/src/config.js
 *
 * Central env reader for the server. Reads `.env.dev` or `.env.prod` at the
 * repo root (selected by `NODE_ENV`), validates required vars, and exports a
 * frozen `config` object. Every other server file reads from here instead of
 * touching `process.env` directly.
 *
 * Convention: if a value is an env var, the deployer MUST set it (no code
 * default — defaults belong in code, exposed values belong in env vars).
 * See the "Required env vars" comment block at the bottom for the full
 * contract.
 *
 * Layout mirrors landing/src/config.js: same section headers (header
 * docstring → required() helper → code constants → required env vars →
 * config object → export). Server-only fields live in this file only.
 */

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Read NODE_ENV BEFORE deciding which file to load. Defaults to dev so a
// bare `node src/index.js` can't accidentally talk to production.
const NODE_ENV = process.env.NODE_ENV || 'development'

// Module-level convenience for the dev/prod split below — no point
// recomputing it inside the conditional.
const IS_PRODUCTION = NODE_ENV === 'production'

// Env files live at the repo root, not in this directory. Resolve the path
// relative to this file so it works regardless of cwd.
const envFileName = NODE_ENV === 'production' ? '.env.prod' : '.env.dev'
const envFilePath = path.resolve(__dirname, `../../${envFileName}`)

dotenv.config({ path: envFilePath })

// Used by `required()` to prefix error messages so deployers can tell at a
// glance which project's config failed to load.
const APP_NAME = 'Server'

/** Required var. Throws at boot if not set.
 *  `''` is allowed because some env vars use empty as a valid value.
 *  Real secrets (MONGODB_URI, JWT_SECRET) are validated by the consumer
 *  when actually used. */
const required = (key) => {
  const value = process.env[key]
  if (value === undefined) {
    throw new Error(
      `[${APP_NAME}] Missing required env var: ${key}\n` +
        `   Looked in: process.env.${key} and ${envFilePath}\n` +
        `   Set it in .env.dev, .env.prod, or your Railway service env vars.\n` +
        `   See README > Environment Variables for the full contract.`,
    )
  }
  return value
}

/** Required URL. Strips trailing slashes so downstream
 *  `${url}/api/...` concatenations can't accidentally produce
 *  `//api/...` if a deployer sets the env var with a trailing `/`. */
const requiredUrl = (key) => required(key).replace(/\/+$/, '')

// ═══════════════════════════════════════════════════════════════════════════
// Code constants
// ═══════════════════════════════════════════════════════════════════════════

// ── Brand identity ──────────────────────────────────────────────────────────
// Mirrored in landing/src/config.js. The server deploy is rooted at `server/`
// and cannot import from `landing/`, so the two copies are kept in lockstep
// by hand and compared by the server smoke.
//
// BRAND_DOMAIN is the project's canonical domain. The API's own host is
// `api.<BRAND_DOMAIN>` once that domain is live; until then the landing
// runs on its Vercel domain and the API on a Railway-generated one.
const BRAND_NAME = 'Grue'
const BRAND_DOMAIN = 'grue.sh'

// ── Server-only constants (NOT mirrored) ────────────────────────────────────

// Server lifecycle. Railway injects PORT in production; `scripts/dev.js`
// injects it locally. The constant is the fallback for a bare
// `node src/index.js`.
const PORT = 5000

// JWT. The session cookie's lifetime and the token's lifetime are the same
// window, so the cookie and the token expire together and the client never
// holds a cookie whose token is already dead.
//
// A visitor who logs into the CLI to hunt the 15 secrets should not be
// signed out between sittings, so the window is generous — a week.
const JWT_EXPIRES_IN = '7d'
const JWT_EXPIRES_IN_MS = 7 * 24 * 60 * 60 * 1000

// Cookie names. Centralised here so the route handlers, the auth middleware
// and the CSRF middleware all read the same constant — the alternative
// (string literals scattered across the server source) is how you end up
// writing to one cookie name and reading from another after a typo.
//
// They are namespaced with the brand because the API and the landing will
// share the `grue.sh` registrable domain once `api.grue.sh` is live, and a
// generic name like `token` would collide with anything else set there.
const JWT_COOKIE_NAME = 'grue_session'
const CSRF_COOKIE_NAME = 'grue_csrf'

// ═══════════════════════════════════════════════════════════════════════════
// Required env vars (deployer must set these — no fallback to constants)
// ═══════════════════════════════════════════════════════════════════════════

const config = Object.freeze({
  // ── Public URLs + brand identity ─────────────────────────────────────────

  // Public URL of this API. The landing reaches the API through a server-side
  // hop rather than calling this origin directly, so this is informational
  // today — it is here for the API's own logs and for the day the landing
  // calls it cross-origin.
  apiUrl: requiredUrl('API_URL'),

  // The landing's canonical public URL.
  landingUrl: requiredUrl('LANDING_URL'),

  // The origins allowed to make credentialed requests, parsed from the
  // comma-separated ALLOWED_ORIGINS var. MUST contain LANDING_URL — the
  // server smoke asserts it.
  //
  // A request with NO Origin header (curl, a native client, server-to-server)
  // is allowed through; see the CORS middleware in src/index.js.
  allowedOrigins: Object.freeze(
    required('ALLOWED_ORIGINS')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ),

  brand: Object.freeze({
    name: BRAND_NAME,
    domain: BRAND_DOMAIN,
  }),

  // ── Server-only ───────────────────────────────────────────────────────────

  env: NODE_ENV,
  isProduction: NODE_ENV === 'production',

  // Railway injects this in prod; scripts/dev.js sets it for local dev.
  // Falls back to the PORT constant only for bare `node src/index.js`.
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : PORT,

  mongoUri: required('MONGODB_URI'),

  jwt: Object.freeze({
    secret: required('JWT_SECRET'),
    expiresIn: JWT_EXPIRES_IN,
    expiresInMs: JWT_EXPIRES_IN_MS,
    cookieName: JWT_COOKIE_NAME,
  }),

  // Cookie that carries the CSRF double-submit token. Readable from
  // JavaScript (NOT httpOnly) — the client must echo its value back via the
  // `X-CSRF-Token` header on mutating requests. See middleware/csrf.js.
  csrf: Object.freeze({
    cookieName: CSRF_COOKIE_NAME,
  }),
})

export default config
