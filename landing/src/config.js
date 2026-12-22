/**
 * landing/src/config.js
 *
 * Central env reader for the landing. Vite exposes `VITE_*` vars on
 * `import.meta.env`.
 *
 * Convention: env vars are required (no code defaults hiding behind them).
 * Dev values live in `.env.dev` at the repo root; prod values live in the
 * Vercel project's env vars.
 *
 * `VITE_API_URL=/` is a real value, not a default: `/` means "same-origin —
 * call `/api/*` on your own origin". `requiredUrl()` strips the trailing
 * slash, so `config.apiUrl` ends up empty and `api.js` builds `/api/...`
 * rather than `//api/...`. The server-side hop that carries the request to
 * the API is the Vite dev proxy in development and the Vercel rewrite in
 * production — see landing/vite.config.js and landing/vercel.json.
 *
 * Layout mirrors server/src/config.js: same section headers (header
 * docstring → required() helper → code constants → required env vars →
 * config object → export). Server-only fields live in server/src/config.js
 * only.
 */

// Used by `required()` to prefix error messages so deployers can tell at a
// glance which project's config failed to load.
const APP_NAME = 'Landing'

/** Required var. Throws at boot if not set.
 *  `''` is allowed because some env vars use empty as a valid value
 *  (the `VITE_API_URL=/` same-origin mode resolves to `''` after
 *  `requiredUrl()` strips the slash). */
const required = (key) => {
  const value = import.meta.env[key]
  if (value === undefined) {
    throw new Error(
      `[${APP_NAME}] Missing required env var: ${key}\n` +
        `   Set it in .env.dev, .env.prod, or your Vercel project env vars.\n` +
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

// The brand's name and domain are CODE constants, not env vars — they are
// public facts about the project, not per-environment configuration. The
// server mirrors these two locally in server/src/config.js (the trees never
// import each other); the server smoke compares them.
const BRAND_NAME = 'Grue'
const BRAND_DOMAIN = 'grue.sh'

// ═══════════════════════════════════════════════════════════════════════════
// Required env vars (deployer must set these — no fallback to constants)
// ═══════════════════════════════════════════════════════════════════════════

const config = Object.freeze({
  // The origin the browser uses to reach the API. Empty in the same-origin
  // mode (`VITE_API_URL=/`), which is what the landing uses in both
  // environments.
  apiUrl: requiredUrl('VITE_API_URL'),

  // The landing's canonical public URL — `og:url`, canonical links, and the
  // absolute URLs the SEO component emits.
  landingUrl: requiredUrl('VITE_LANDING_URL'),

  brand: Object.freeze({
    name: BRAND_NAME,
    domain: BRAND_DOMAIN,
  }),
})

export default config
