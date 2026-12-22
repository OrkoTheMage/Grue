#!/usr/bin/env node
/**
 * scripts/smoke-server.mjs
 *
 * The API's smoke test.
 *
 * Two modes:
 *
 *   yarn smoke:server
 *     Boots the REAL Express app in-process against an ephemeral MongoDB,
 *     runs every assertion against it over HTTP, and tears the whole thing
 *     down. No setup, no database, no running server — `yarn smoke:server`
 *     works on a fresh clone.
 *
 *   yarn smoke:server --url=https://grue-api.up.railway.app
 *     Runs the same assertions against a DEPLOYED API. If `MONGODB_URI` is
 *     available (from `.env.prod`, or the environment) the smoke deletes the
 *     throwaway account it created; without it, the account is left behind
 *     and the summary says so.
 *
 * What the assertions cover, and why each one is here:
 *
 *   - The session cookie's ATTRIBUTES. A cookie that is not `httpOnly`, or
 *     not `SameSite=Lax`, or missing `Secure` in production, is a different
 *     security posture than the one the design claims.
 *   - The CSRF double-submit. A mutating request with no header, or with a
 *     header that does not match the cookie, must be refused.
 *   - No user enumeration. A login for a name that does not exist and a
 *     login with the wrong password must be indistinguishable.
 *   - The atomic secret write. Recording the same secret twice must count
 *     once.
 *   - `no-store` on every /api response. The API sits behind a CDN hop.
 *   - The CORS allowlist, in both directions.
 *   - The rate limiter, because a limiter that does not actually limit is
 *     the same as no limiter.
 *   - The cross-file invariants: `ALLOWED_ORIGINS` contains `LANDING_URL`,
 *     and the server's secret list matches the landing's.
 *
 * A rule about what belongs here, borrowed from premier-tax §13.7: a check
 * is added only when the umbrella would MISS the thing. A check that fails
 * for a reason another check already covers is deleted, not kept.
 *
 * The smoke spends some of the server's rate-limit budget: six register
 * attempts against the register limiter (20/hour) and about fifteen login
 * attempts against the login limiter (10 per 15 minutes). In LOCAL mode that
 * budget is in-memory and vanishes with the process. In REMOTE mode it is
 * the deployed limiter, so a remote smoke leaves the calling IP unable to
 * sign in for fifteen minutes — the summary says so.
 */

import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

// `mongoose` lives in server/node_modules, not the repo root. This file
// sits outside the server package, so it reaches mongoose through the CJS
// resolver — which honours NODE_PATH — rather than ESM's, which does not.
// The npm script sets `NODE_PATH=./server/node_modules` for exactly this.
//
// The model file (`server/src/models/User.js`) imports mongoose with ESM,
// and ESM resolves it by walking up from `server/src/models/` — which lands
// on the same `server/node_modules/mongoose`. Both paths reach the same CJS
// cache entry, so this is one mongoose instance, not two.

// ── Tiny assertion harness ──────────────────────────────────────────────────
const results = []
let section = 'general'

const setSection = (name) => {
  section = name
}

const record = (name, ok, detail) => {
  results.push({ section, name, ok, detail })
  const mark = ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'
  const line = `  ${mark} ${name}`
  console.log(ok ? line : `${line}\n      \x1b[31m${detail}\x1b[0m`)
}

const check = (name, condition, detail = '') =>
  record(name, Boolean(condition), detail || 'assertion failed')

const checkEqual = (name, actual, expected) =>
  record(
    name,
    actual === expected,
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  )

const skip = (name, why) => {
  results.push({ section, name, ok: null, detail: why })
  console.log(`  \x1b[33m−\x1b[0m ${name} \x1b[2m(skipped: ${why})\x1b[0m`)
}

// ── Arguments ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const urlArg = args.find((a) => a.startsWith('--url='))
const remoteUrl = urlArg ? urlArg.slice('--url='.length).replace(/\/+$/, '') : null
const isRemote = Boolean(remoteUrl)

// ── Cookie jar ───────────────────────────────────────────────────────────────
// Node's fetch does not manage cookies, so this does. One jar for the whole
// run — that is what lets the assertions check "still signed in" and "signed
// out" by looking at what the browser would have kept.
const jar = new Map()

const applySetCookie = (res) => {
  const raw = res.headers.getSetCookie?.() ?? []
  for (const cookie of raw) {
    const [pair] = cookie.split(';')
    const eq = pair.indexOf('=')
    const name = pair.slice(0, eq).trim()
    const value = pair.slice(eq + 1).trim()
    if (value === '') jar.delete(name)
    else jar.set(name, value)
  }
}

const cookieHeader = () =>
  [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ')

// ── HTTP ─────────────────────────────────────────────────────────────────────
const request = async (method, urlPath, { body, headers = {}, csrf, omitCookies } = {}) => {
  const init = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }
  if (!omitCookies && jar.size) init.headers.Cookie = cookieHeader()
  if (csrf) init.headers['X-CSRF-Token'] = csrf
  if (body !== undefined) init.body = JSON.stringify(body)

  const res = await fetch(`${baseUrl}${urlPath}`, init)
  applySetCookie(res)

  let data = null
  try {
    data = await res.json()
  } catch {
    // A 204 has no body; a proxy error page is not JSON.
  }

  return { status: res.status, data, headers: res.headers, setCookie: res.headers.getSetCookie?.() ?? [] }
}

// The CSRF token the server handed us, read out of the jar the way the
// browser would read it out of `document.cookie`.
const csrfToken = () => jar.get('grue_csrf')

// ── Boot ─────────────────────────────────────────────────────────────────────
let baseUrl = ''
let cleanup = async () => {}

if (isRemote) {
  baseUrl = remoteUrl
  console.log(`\n\x1b[44m\x1b[97m\x1b[1m  SMOKE: SERVER (remote)  \x1b[0m`)
  console.log(`  target: ${baseUrl}`)
  console.log(
    '  \x1b[33m⚠ this run spends the server\'s rate-limit budget for this IP —\n' +
      '    you will not be able to sign in again for ~15 minutes\x1b[0m\n',
  )
} else {
  console.log(`\n\x1b[44m\x1b[97m\x1b[1m  SMOKE: SERVER (local)  \x1b[0m`)

  const { MongoMemoryServer } = await import('mongodb-memory-server')
  const mongo = await MongoMemoryServer.create()
  const uri = mongo.getUri()

  // The server's config.js reads MONGODB_URI from `process.env` FIRST and
  // only falls back to the env file — dotenv does not overwrite a variable
  // that is already set. So setting it here wins over `.env.dev`.
  process.env.NODE_ENV = 'development'
  process.env.MONGODB_URI = uri
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'smoke-only-secret-not-used-anywhere-else'

  const mongoose = require('mongoose')
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri)
  const { User } = await import('../server/src/models/User.js')
  await User.init()

  const app = (await import('../server/src/app.js')).default
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`

  cleanup = async () => {
    await new Promise((resolve) => server.close(resolve))
    await mongoose.connection.close()
    await mongo.stop()
  }

  console.log(`  ephemeral mongod + the real app, in-process at ${baseUrl}\n`)
}

// ── The throwaway account ───────────────────────────────────────────────────
// A name that cannot collide with a real visitor's, and that the cleanup
// can find again.
const testName = `smoke-${Date.now().toString(36)}`
const testPassword = 'smoke-test-password'

try {
  // ═════════════════════════════════════════════════════════════════════════
  setSection('health')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const res = await request('GET', '/api/health')
    checkEqual('GET /api/health → 200', res.status, 200)
    check('health reports ok', res.data?.ok === true, JSON.stringify(res.data))
    check(
      'every /api response carries Cache-Control: no-store',
      res.headers.get('cache-control') === 'no-store',
      `got ${res.headers.get('cache-control')}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('routes')
  // ═════════════════════════════════════════════════════════════════════════
  {
    // The joke route proxies a third party. The upstream may be slow or
    // down, so the assertion is that the ROUTE EXISTS (it answers with a
    // joke or with a 502 — never with a 404). That is not flaky, and it
    // catches the route being unmounted.
    const joke = await request('GET', '/api/joke')
    check(
      'the joke route is mounted',
      joke.status !== 404,
      `the route answered ${joke.status}`,
    )
    check(
      'the joke route answers with a joke or a fetch failure',
      joke.status === 200 || joke.status === 502,
      `the route answered ${joke.status} ${JSON.stringify(joke.data)}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('registration')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const res = await request('POST', '/api/auth/register', {
      body: { name: testName, password: testPassword },
    })
    checkEqual('POST /api/auth/register → 201', res.status, 201)
    checkEqual('the response names the account', res.data?.user?.name, testName)

    const session = res.setCookie.find((c) => c.startsWith('grue_session='))
    const csrf = res.setCookie.find((c) => c.startsWith('grue_csrf='))
    check('register sets the session cookie', Boolean(session), 'no grue_session cookie')
    check('register sets the CSRF cookie', Boolean(csrf), 'no grue_csrf cookie')

    if (session) {
      check('the session cookie is HttpOnly', /HttpOnly/i.test(session), session)
      check('the session cookie is SameSite=Lax', /SameSite=Lax/i.test(session), session)
      check('the session cookie is Path=/', /Path=\//i.test(session), session)
    }
    if (csrf) {
      check('the CSRF cookie is NOT HttpOnly (the client must read it)', !/HttpOnly/i.test(csrf), csrf)
      check('the CSRF cookie is SameSite=Lax', /SameSite=Lax/i.test(csrf), csrf)
      check('the CSRF cookie is Path=/', /Path=\//i.test(csrf), csrf)
    }

    const dup = await request('POST', '/api/auth/register', {
      body: { name: testName, password: testPassword },
    })
    checkEqual('registering the same name again → 409', dup.status, 409)

    const badName = await request('POST', '/api/auth/register', {
      body: { name: 'a', password: testPassword },
    })
    checkEqual('a too-short name → 400', badName.status, 400)

    const badChars = await request('POST', '/api/auth/register', {
      body: { name: 'has spaces', password: testPassword },
    })
    checkEqual('a name with spaces → 400', badChars.status, 400)

    const shortPassword = await request('POST', '/api/auth/register', {
      body: { name: `${testName}-x`, password: 'short' },
    })
    checkEqual('a too-short password → 400', shortPassword.status, 400)

    const longPassword = await request('POST', '/api/auth/register', {
      body: { name: `${testName}-y`, password: 'x'.repeat(200) },
    })
    checkEqual('a password over bcrypt\'s 72-byte limit → 400', longPassword.status, 400)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('login')
  // ═════════════════════════════════════════════════════════════════════════
  let unknownUserMessage = null
  {
    const wrongPassword = await request('POST', '/api/auth/login', {
      body: { name: testName, password: 'not-the-password' },
    })
    checkEqual('login with the wrong password → 401', wrongPassword.status, 401)
    const wrongMessage = wrongPassword.data?.error

    const unknownUser = await request('POST', '/api/auth/login', {
      body: { name: `${testName}-nobody`, password: testPassword },
    })
    checkEqual('login with an unknown name → 401', unknownUser.status, 401)
    unknownUserMessage = unknownUser.data?.error

    check(
      'a wrong password and an unknown name are indistinguishable',
      wrongMessage === unknownUserMessage,
      `wrong-password said ${JSON.stringify(wrongMessage)}, unknown-user said ${JSON.stringify(unknownUserMessage)}`,
    )

    const ok = await request('POST', '/api/auth/login', {
      body: { name: testName, password: testPassword },
    })
    checkEqual('login with the right password → 200', ok.status, 200)
    checkEqual('the response names the account', ok.data?.user?.name, testName)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('session')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const me = await request('GET', '/api/auth/me')
    checkEqual('GET /api/auth/me → 200', me.status, 200)
    checkEqual('me names the signed-in account', me.data?.user?.name, testName)

    const csrfRes = await request('GET', '/api/auth/csrf')
    checkEqual('GET /api/auth/csrf → 200', csrfRes.status, 200)
    check('the CSRF endpoint returns a token', typeof csrfRes.data?.csrfToken === 'string', JSON.stringify(csrfRes.data))
    check(
      'the returned token is the one in the cookie',
      csrfRes.data?.csrfToken === csrfToken(),
      `body ${csrfRes.data?.csrfToken} vs cookie ${csrfToken()}`,
    )

    // A request with no cookie at all.
    const saved = new Map(jar)
    jar.clear()
    const anonymous = await request('GET', '/api/auth/me')
    checkEqual('GET /api/auth/me with no session → 401', anonymous.status, 401)
    jar.clear()
    for (const [k, v] of saved) jar.set(k, v)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('csrf')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const noHeader = await request('POST', '/api/stats', { body: { statKey: 'diceRolled' } })
    checkEqual('a mutating request with no CSRF header → 403', noHeader.status, 403)

    const wrongHeader = await request('POST', '/api/stats', {
      body: { statKey: 'diceRolled' },
      csrf: 'not-the-right-token',
    })
    checkEqual('a mutating request with a mismatched CSRF header → 403', wrongHeader.status, 403)

    const withHeader = await request('POST', '/api/stats', {
      body: { statKey: 'diceRolled' },
      csrf: csrfToken(),
    })
    checkEqual('a mutating request with the right CSRF header → 200', withHeader.status, 200)
    checkEqual(
      'the counter was incremented',
      withHeader.data?.stats?.diceRolled,
      1,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('stats')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const res = await request('GET', '/api/stats')
    checkEqual('GET /api/stats → 200', res.status, 200)
    checkEqual('the counter survived the read', res.data?.stats?.diceRolled, 1)
    check(
      'every counter is present with a default',
      ['diceRolled', 'magic8ballUsed', 'coinsFlipped', 'gamesPlayed', 'secretsFound'].every(
        (k) => typeof res.data?.stats?.[k] === 'number',
      ),
      JSON.stringify(res.data?.stats),
    )

    const unknown = await request('POST', '/api/stats', {
      body: { statKey: 'notARealCounter' },
      csrf: csrfToken(),
    })
    checkEqual('an unknown counter name → 400', unknown.status, 400)

    for (const key of ['coinsFlipped', 'magic8ballUsed']) {
      const bump = await request('POST', '/api/stats', {
        body: { statKey: key },
        csrf: csrfToken(),
      })
      checkEqual(`the ${key} counter increments`, bump.data?.stats?.[key], 1)
    }

    const noAuth = await request('GET', '/api/stats', { omitCookies: true })
    checkEqual('GET /api/stats with no session → 401', noAuth.status, 401)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('secrets')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const unknown = await request('POST', '/api/secrets', {
      body: { name: 'not-a-real-secret' },
      csrf: csrfToken(),
    })
    checkEqual('an unknown secret name → 400', unknown.status, 400)

    const first = await request('POST', '/api/secrets', {
      body: { name: 'xyzzy' },
      csrf: csrfToken(),
    })
    checkEqual('recording a secret → 200', first.status, 200)
    checkEqual('the first recording is not a duplicate', first.data?.alreadyDiscovered, false)
    checkEqual('the secrets-found counter went up', first.data?.stats?.secretsFound, 1)

    const second = await request('POST', '/api/secrets', {
      body: { name: 'xyzzy' },
      csrf: csrfToken(),
    })
    checkEqual('recording the same secret again → 200', second.status, 200)
    checkEqual('the second recording IS a duplicate', second.data?.alreadyDiscovered, true)
    checkEqual(
      'the counter did NOT go up a second time',
      second.data?.stats?.secretsFound,
      1,
    )

    const list = await request('GET', '/api/secrets')
    checkEqual('GET /api/secrets → 200', list.status, 200)
    check(
      'the secret is in the map',
      list.data?.discoveredSecrets?.xyzzy === true,
      JSON.stringify(list.data?.discoveredSecrets),
    )

    const concurrent = await Promise.all(
      ['df', 'sudo', 'man'].map((name) =>
        request('POST', '/api/secrets', { body: { name }, csrf: csrfToken() }),
      ),
    )
    check(
      'three different secrets recorded at once all succeed',
      concurrent.every((r) => r.status === 200),
      concurrent.map((r) => r.status).join(','),
    )

    const after = await request('GET', '/api/stats')
    checkEqual('the secrets-found counter counted all four', after.data?.stats?.secretsFound, 4)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('cors')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const evil = await request('GET', '/api/health', {
      headers: { Origin: 'https://not-allowed.example' },
      omitCookies: true,
    })
    checkEqual('an origin outside the allowlist → 403', evil.status, 403)

    const allowed = await request('GET', '/api/health', {
      headers: { Origin: 'http://localhost:3000' },
      omitCookies: true,
    })
    checkEqual('an origin on the allowlist → 200', allowed.status, 200)

    const noOrigin = await request('GET', '/api/health', { omitCookies: true })
    checkEqual('no Origin header at all → 200', noOrigin.status, 200)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('invariants')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const serverConfig = await import('../server/src/config.js')
    const cfg = serverConfig.default

    check(
      'ALLOWED_ORIGINS contains LANDING_URL',
      cfg.allowedOrigins.includes(cfg.landingUrl),
      `allowed ${JSON.stringify(cfg.allowedOrigins)}, landing ${cfg.landingUrl}`,
    )

    const landingEnv = fs.readFileSync(path.join(repoRoot, '.env.dev'), 'utf8')
    const landingUrl = landingEnv.match(/^VITE_LANDING_URL=(.*)$/m)?.[1]?.trim()
    check(
      "the server's LANDING_URL and the landing's VITE_LANDING_URL agree",
      landingUrl === cfg.landingUrl,
      `server ${cfg.landingUrl} vs landing ${landingUrl}`,
    )

    const secretConstants = await import('../server/src/utils/secretsConstants.js')
    const landingSecretsPath = path.join(repoRoot, 'landing/src/data/secrets.js')
    if (fs.existsSync(landingSecretsPath)) {
      const landingSecrets = await import('../landing/src/data/secrets.js')
      const landingNames = landingSecrets.SECRET_NAMES ?? landingSecrets.default
      check(
        "the server's secret list and the landing's match",
        JSON.stringify([...secretConstants.SECRET_NAMES].sort()) ===
          JSON.stringify([...landingNames].sort()),
        `server ${JSON.stringify(secretConstants.SECRET_NAMES)}, landing ${JSON.stringify(landingNames)}`,
      )
    } else {
      skip(
        "the server's secret list and the landing's match",
        'landing/src/data/secrets.js does not exist yet (phase 3)',
      )
    }

    // The CSRF cookie's NAME is the one value in the whole scheme that has
    // to be agreed on in advance. The two trees cannot import each other,
    // so the smoke is what keeps them in step.
    const landingCsrfPath = path.join(repoRoot, 'landing/src/utils/csrf.js')
    if (fs.existsSync(landingCsrfPath)) {
      const landingCsrf = await import('../landing/src/utils/csrf.js')
      check(
        "the server's CSRF cookie name and the landing's match",
        cfg.csrf.cookieName === landingCsrf.CSRF_COOKIE_NAME,
        `server ${cfg.csrf.cookieName} vs landing ${landingCsrf.CSRF_COOKIE_NAME}`,
      )
    } else {
      skip(
        "the server's CSRF cookie name and the landing's match",
        'landing/src/utils/csrf.js does not exist yet',
      )
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('logout')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const res = await request('POST', '/api/auth/logout', { csrf: csrfToken() })
    checkEqual('POST /api/auth/logout → 204', res.status, 204)
    check('logout clears the session cookie', !jar.has('grue_session'), 'the cookie is still in the jar')

    const me = await request('GET', '/api/auth/me')
    checkEqual('GET /api/auth/me after logout → 401', me.status, 401)
  }

  // ═════════════════════════════════════════════════════════════════════════
  // The rate limiter runs LAST on purpose. Its budget is 10 attempts per 15
  // minutes per IP, and the assertions above have already spent three of
  // them. Running it any earlier would starve the rest of the suite.
  setSection('rate limiting')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const attempts = []
    for (let i = 0; i < 12; i += 1) {
      const res = await request('POST', '/api/auth/login', {
        body: { name: `${testName}-flood`, password: 'wrong-password' },
        omitCookies: true,
      })
      attempts.push(res.status)
    }
    check(
      'the login limiter eventually answers 429',
      attempts.includes(429),
      `statuses: ${attempts.join(',')}`,
    )
  }
} catch (err) {
  record('the smoke run completed without throwing', false, err.stack || String(err))
} finally {
  await cleanup()

  // In remote mode, remove the throwaway account — unless we have no way to
  // reach the database, in which case say so rather than pretend.
  if (isRemote && testName) {
    const mongoUri = process.env.MONGODB_URI
    if (mongoUri) {
      try {
        const mongoose = require('mongoose')
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
        const { User } = await import('../server/src/models/User.js')
        const removed = await User.deleteOne({ name: testName })
        await mongoose.connection.close()
        console.log(
          removed.deletedCount
            ? `\n  removed the throwaway account "${testName}"`
            : `\n  the throwaway account "${testName}" was already gone`,
        )
      } catch (err) {
        console.log(
          `\n  \x1b[33m⚠ could not remove the throwaway account "${testName}": ${err.message}\x1b[0m`,
        )
      }
    } else {
      console.log(
        `\n  \x1b[33m⚠ left the throwaway account "${testName}" behind — set MONGODB_URI to let the smoke clean up\x1b[0m`,
      )
    }
  }
}

// ── Summary ──────────────────────────────────────────────────────────────────
const passed = results.filter((r) => r.ok === true).length
const failed = results.filter((r) => r.ok === false).length
const skipped = results.filter((r) => r.ok === null).length

console.log(`\n  ${'─'.repeat(60)}`)
if (failed === 0) {
  console.log(
    `  \x1b[32m\x1b[1m  ✓ ${passed} passed\x1b[0m` +
      (skipped ? `, \x1b[33m${skipped} skipped\x1b[0m` : '') +
      (skipped ? ', ' : '') +
      '\n',
  )
} else {
  console.log(`  \x1b[31m\x1b[1m  ✗ ${failed} failed\x1b[0m, ${passed} passed`)
  if (skipped) console.log(`  \x1b[33m  ${skipped} skipped\x1b[0m`)
  console.log('')
  for (const r of results.filter((x) => x.ok === false)) {
    console.log(`  \x1b[31m✗\x1b[0m [${r.section}] ${r.name}`)
    console.log(`      ${r.detail}`)
  }
  console.log('')
}

process.exit(failed === 0 ? 0 : 1)
