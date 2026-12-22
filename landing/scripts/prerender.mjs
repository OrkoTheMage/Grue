#!/usr/bin/env node
/**
 * landing/scripts/prerender.mjs
 *
 * Pre-render every public route's HTML at build time.
 *
 * Why this exists
 *   Vite's default SPA build emits a single `index.html` that React mounts
 *   into. The `<meta>` tags in that file are the home page's defaults —
 *   every route serves the same head until React mounts and the SEO
 *   component overwrites the tags. Twitter, Facebook, LinkedIn, Discord,
 *   WhatsApp and most other crawlers fetch the page server-side and never
 *   wait for JavaScript, so they read the static head. Every project page
 *   would show the home page's card, and the project pages' content — a
 *   name, a tagline, a description — would not be in the HTML at all.
 *
 *   This script runs after `vite build`, spins up `vite preview` against
 *   the freshly built `dist/`, drives a headless browser through every
 *   public route, and writes the React-mounted HTML (with the SEO
 *   component's per-page meta tags baked in) back to
 *   `dist/<route>/index.html`. Vercel then serves the pre-rendered file at
 *   the matching URL, and the crawlers see per-page meta tags and real
 *   content directly.
 *
 * Routes
 *   The list below is the SEO-relevant subset of `src/App.jsx`'s route
 *   declarations:
 *
 *     /            the CLI — client-only by nature, and its content is a
 *                  terminal that only means anything with JavaScript
 *                  running. Skipped on purpose.
 *     /resume      the resume.
 *     /:slug       the four projects and the three games.
 *
 *   The catch-all is not prerendered — a 404 should not be indexed, and
 *   the project route renders it for an unknown slug.
 *
 * Build pipeline
 *   Wired into `landing/package.json`'s `build` script:
 *
 *     "build": "vite build --mode prod && node ./scripts/prerender.mjs"
 *
 *   Vercel's project is rooted at `landing/`, so its install picks up
 *   `puppeteer-core` and `@sparticuz/chromium` from this package's
 *   devDependencies — that is why those two live here and not in the repo
 *   root.
 *
 * Idempotency
 *   The script overwrites any existing `dist/<route>/index.html` rather
 *   than diffing, so a partial previous run does not leave stale files
 *   behind.
 */

import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const landingRoot = path.resolve(__dirname, '..')
const distRoot = path.join(landingRoot, 'dist')

/**
 * The routes to prerender, and a marker each one's HTML must contain.
 *
 * The marker is the check that the prerender actually worked: a route
 * whose HTML does not contain its own content was not really rendered, and
 * shipping it would be worse than shipping nothing.
 */
const ROUTES = [
  { path: '/resume', expect: 'grue.sh / resume' },
  { path: '/js-presenter', expect: 'JS Presenter' },
  { path: '/cli-presenter', expect: 'CLI Presenter' },
  { path: '/orkos-todo-tool', expect: "Orko's Todo Tool" },
  { path: '/cli-system-fetch', expect: 'CLI System Fetch' },
  { path: '/in-between', expect: 'In-Between' },
  { path: '/sigil', expect: 'Sigil' },
  { path: '/venture', expect: 'Venture' },
]

/**
 * Routes that are LOADED but not written.
 *
 * The CLI at `/` is client-only by nature — its content is a terminal
 * that only means anything with JavaScript running — so there is nothing
 * to prerender. But loading it in the same real browser is still worth
 * doing: it catches a runtime error on the site's most important page,
 * which a JSDOM smoke cannot (JSDOM is not a browser, and the CLI's
 * timers, animations and media APIs all behave differently there).
 */
const CHECK_ONLY = [{ path: '/' }]

/**
 * Find a free port for the preview server.
 *
 * The preview server is started on a port nothing else is using, so the
 * prerender does not collide with a dev server the developer happens to
 * have open.
 */
const findFreePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })

/**
 * The Chrome to drive.
 *
 * Three sources, in order:
 *
 *   1. `PUPPETEER_EXECUTABLE_PATH` — an explicit override.
 *   2. `@sparticuz/chromium` — the build environment. Vercel's build runs
 *      in a sandbox with no browser, and this package ships one that
 *      works there.
 *   3. The local Puppeteer cache — the developer's machine. `puppeteer`
 *      (not `puppeteer-core`) downloads a Chrome into it; this script
 *      finds the newest one.
 */
const resolveExecutablePath = async () => {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return process.env.PUPPETEER_EXECUTABLE_PATH
  }

  try {
    const chromium = await import('@sparticuz/chromium')
    return await chromium.default.executablePath()
  } catch {
    // Not available — fall through to the local cache.
  }

  const cacheRoot = path.join(os.homedir(), '.cache', 'puppeteer', 'chrome')
  if (!fs.existsSync(cacheRoot)) {
    throw new Error(
      'No Chrome found. Install one (npx puppeteer browsers install chrome) ' +
        'or set PUPPETEER_EXECUTABLE_PATH.',
    )
  }

  const candidates = fs
    .readdirSync(cacheRoot)
    .map((dir) => path.join(cacheRoot, dir, 'chrome-linux64', 'chrome'))
    .filter((file) => fs.existsSync(file))
    .sort()

  if (candidates.length === 0) {
    throw new Error('No Chrome binary found in the Puppeteer cache.')
  }

  return candidates[candidates.length - 1]
}

/** Start `vite preview` against the freshly built dist/ and wait for it. */
const startPreviewServer = async (port) => {
  const child = spawn(
    path.join(landingRoot, 'node_modules', '.bin', 'vite'),
    ['preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { cwd: landingRoot, stdio: ['ignore', 'pipe', 'pipe'] },
  )

  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('the preview server did not start in time')),
      30000,
    )
    child.stderr.on('data', (chunk) => process.stderr.write(`[preview] ${chunk}`))
    child.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`the preview server exited early (code ${code})`))
    })

    // Poll the port instead of parsing stdout: Vite's banner is wrapped in
    // ANSI colour codes when the build forces colour (as Vercel does), which
    // breaks a plain `includes('Local:')` match.
    const poll = () => {
      const socket = net.connect(port, '127.0.0.1')
      socket.once('connect', () => {
        socket.destroy()
        clearTimeout(timer)
        child.removeAllListeners('exit')
        resolve()
      })
      socket.once('error', () => {
        socket.destroy()
        setTimeout(poll, 250)
      })
    }
    poll()
  })

  return child
}

const stopPreviewServer = async (child) => {
  if (!child || child.killed) return
  await new Promise((resolve) => {
    child.once('exit', resolve)
    child.kill('SIGTERM')
    setTimeout(() => {
      child.kill('SIGKILL')
      resolve()
    }, 5000)
  })
}

const run = async () => {
  if (!fs.existsSync(distRoot)) {
    throw new Error('dist/ does not exist — run `vite build` first.')
  }

  const port = await findFreePort()
  const executablePath = await resolveExecutablePath()

  console.log(`[prerender] chrome: ${executablePath}`)
  console.log(`[prerender] preview server on port ${port}`)

  const server = await startPreviewServer(port)
  let browser = null

  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: 'shell',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    })

    for (const route of [...ROUTES, ...CHECK_ONLY]) {
      const page = await browser.newPage()

      // A page that throws is a broken page, and a broken page that ships
      // is exactly what this script exists to prevent. The prerender is
      // the only place a REAL browser loads every route, so it is the
      // place to catch it.
      //
      // Resource-load failures are NOT script errors, and they are
      // expected here: the API is not running during a build, so the
      // landing's session check and its CSRF-token refresh both fail to
      // load. The provider handles that (the visitor is simply "not
      // signed in"), and a failed fetch is the browser reporting a
      // network status — not the page misbehaving.
      const errors = []
      const isResourceFailure = (text) =>
        /Failed to load resource|net::ERR|NS_ERROR|status of \d{3}/i.test(text)

      page.on('pageerror', (err) => errors.push(`uncaught: ${err.message}`))
      page.on('console', (message) => {
        if (message.type() !== 'error') return
        if (isResourceFailure(message.text())) return
        errors.push(message.text())
      })

      await page.setViewport({ width: 1280, height: 900 })

      // `domcontentloaded` plus an explicit wait for the route's own content
      // — NOT `networkidle0`.
      //
      // The project pages autoplay a local mp4. A media element keeps the
      // network busy for as long as it is buffering, so `networkidle0` waits
      // for a quiet that a 3MB video may never deliver, and the prerender
      // fails on a page that rendered perfectly well.
      //
      // Waiting for the content to be IN the DOM is both faster and
      // deterministic: it is the thing the prerender actually cares about.
      await page.goto(`http://127.0.0.1:${port}${route.path}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      })

      if (route.expect) {
        await page.waitForFunction(
          (text) => document.body?.textContent?.includes(text),
          { timeout: 20000 },
          route.expect,
        )
      }

      // The SEO component writes the head in an effect; give it a tick.
      await new Promise((resolve) => setTimeout(resolve, 400))

      // The API is not running during a build, so the CLI's session check
      // fails. That is a FAILED FETCH, not an error — the provider handles
      // it — and it does not appear in the console.
      if (errors.length > 0) {
        throw new Error(
          `${route.path} logged ${errors.length} error(s) in the browser:\n` +
            errors.map((e) => `    - ${e}`).join('\n'),
        )
      }

      if (!route.expect) {
        console.log(`  ✓ ${route.path} loaded with no console errors`)
        await page.close()
        continue
      }

      const html = await page.content()

      if (!html.includes(route.expect)) {
        throw new Error(
          `${route.path} did not render its own content (expected ${JSON.stringify(route.expect)})`,
        )
      }

      const outPath = path.join(distRoot, route.path.replace(/^\//, ''), 'index.html')
      fs.mkdirSync(path.dirname(outPath), { recursive: true })
      fs.writeFileSync(outPath, html)

      console.log(`  ✓ ${route.path} → ${path.relative(landingRoot, outPath)}`)

      await page.close()
    }
  } finally {
    if (browser) await browser.close()
    await stopPreviewServer(server)
  }

  console.log(`[prerender] ${ROUTES.length} routes written`)
}

await run()
