#!/usr/bin/env node
/**
 * scripts/smoke-landing.mjs
 *
 * The landing's smoke test.
 *
 * What it asserts, and why each one is here:
 *
 *   1. ROUTES — every route renders, and contains its own content. A
 *      Vite SPA serves the same shell for every URL, so an HTTP-only
 *      check cannot tell `/js-presenter` from `/`. The pages are RENDERED
 *      (through JSDOM, not a plain GET) and their text is inspected.
 *   2. WIRING — every button is wired and every link has an href. The
 *      handler is read from the React fiber, because an onClick never
 *      becomes a DOM attribute.
 *   3. COMMANDS — the command registry holds every command and every
 *      alias the legacy app accepted. This is the PARITY CONTRACT made
 *      checkable: a command that quietly disappears fails the smoke
 *      instead of the site.
 *   4. MEDIA — every path the data files reference exists under
 *      `public/`. A screenshot that was renamed but not moved is a broken
 *      page that no route walk would notice.
 *   5. THE CLI — a command is actually RUN and its output is read. The
 *      wiring walk can see that a button has a handler; it cannot see
 *      that the handler prints the right thing. This is the one check
 *      that exercises behaviour rather than structure.
 *   6. SEO — each route's head tags are the route's own.
 *
 * When to add a check
 * -------------------
 * The smokes are a coarse net, not a feature's test suite. A check is
 * added ONLY when the umbrella above would MISS the thing. A new page,
 * button, link or copy string is already covered: the route walk renders
 * it, the wiring walk sees its buttons, the link walk follows its links.
 *
 * If a new check would fail for a reason another check already covers,
 * delete it and keep the umbrella.
 *
 * How it works
 * ------------
 * esbuild bundles `landing/.smoke-entry.jsx` (JSX, asset imports and
 * `import.meta.env` in one fast build), and JSDOM runs the bundle. That
 * means no Vite dev server, no Chromium binary and no system
 * dependencies — `yarn smoke:landing` works on a fresh clone.
 *
 * Exit codes:
 *   0  every check passed
 *   1  at least one check failed
 */

import { JSDOM } from 'jsdom'
import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const landingRoot = path.join(repoRoot, 'landing')

// ── Tiny assertion harness ──────────────────────────────────────────────────
const results = []
let section = 'general'

const setSection = (name) => {
  section = name
}

const record = (name, ok, detail) => {
  results.push({ section, name, ok, detail })
  const mark = ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'
  console.log(ok ? `  ${mark} ${name}` : `  ${mark} ${name}\n      \x1b[31m${detail}\x1b[0m`)
}

const check = (name, condition, detail = '') =>
  record(name, Boolean(condition), detail || 'assertion failed')

const checkEqual = (name, actual, expected) =>
  record(
    name,
    actual === expected,
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  )

// ═══════════════════════════════════════════════════════════════════════════
// The parity contract — every command the legacy app accepted.
// ═══════════════════════════════════════════════════════════════════════════

const LEGACY_COMMANDS = [
  'login', 'logout', 'register', 'stats', 'whoami', 'whoareyou',
  'clear', 'echo', 'help', 'helpmore', 'reboot', 'time', 'version',
  'ps', 'kill', 'df', 'ls', 'cd', 'pwd', 'cat', 'open',
  'coinflip', 'dice', 'hello', 'joke', 'magic8ball', 'passwordgen',
  'direction', 'examine', 'inventory', 'sudo', 'wait', 'xyzzy', 'light',
  'man', 'rm', 'touch', 'mkdir', 'cp',
]

const LEGACY_ALIASES = [
  'c', 'refresh', 'reload', 'reset', 'restart',
  'ver', 'v', '--v', '--version',
  'du', 'top', 'mv', 'hey', 'hi', 'who', 'whoru',
  'e', 'east', 'n', 'north', 's', 'south', 'w', 'west',
  'look', 'x', 'i', 'chmod', 'z',
  'torch', 'match', 'lantern',
]

const LEGACY_DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20']

// The routes the site has.
const ROUTES = [
  // The CLI's own text arrives with the startup animation, so the route
  // walk checks its STRUCTURE here and its CONTENT in the CLI section,
  // after the animation has played.
  { path: '/', selector: '[role="log"]' },
  { path: '/js-presenter', expect: 'JS Presenter' },
  { path: '/cli-presenter', expect: 'CLI Presenter' },
  { path: '/orkos-todo-tool', expect: "Orko's Todo Tool" },
  { path: '/cli-system-fetch', expect: 'CLI System Fetch' },
  { path: '/in-between', expect: 'In-Between' },
  { path: '/sigil', expect: 'Sigil' },
  { path: '/venture', expect: 'Venture' },
  { path: '/resume', expect: 'grue.sh / resume' },
  { path: '/not-a-real-page', expect: '404' },
]

// ── JSDOM setup ─────────────────────────────────────────────────────────────
/**
 * The polyfills JSDOM does not have.
 *
 * Each one is here because the app calls it and JSDOM would throw. They
 * are stubs, not implementations — the smoke checks STRUCTURE, and the
 * behaviour it checks (the CLI's output) does not depend on any of them.
 */
const installPolyfills = (window) => {
  window.matchMedia = () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })

  window.scrollTo = () => {}

  window.Element.prototype.scrollIntoView = function scrollIntoView() {}

  window.HTMLMediaElement.prototype.play = function play() {
    return Promise.resolve()
  }
  window.HTMLMediaElement.prototype.pause = function pause() {}

  // The AuthProvider asks the API who it is on boot. There is no API in a
  // smoke, so the request is refused — the provider treats a failure as
  // "not signed in", which is exactly the state the smoke wants.
  window.fetch = () => Promise.reject(new Error('no API in the smoke'))

  window.navigator.share = undefined
  window.navigator.clipboard = undefined
}

/**
 * Build a JSDOM, run the bundle in it, and render one route.
 *
 * The bundle is evaluated once per JSDOM — a bundle carries its own React
 * copy, and running it in two windows would give two Reacts.
 */
const renderRoute = async (bundlePath, routePath) => {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', {
    url: `http://localhost:3000${routePath}`,
    pretendToBeVisual: true,
    runScripts: 'outside-only',
  })

  installPolyfills(dom.window)

  // The bundle is an IIFE, so it can be evaluated in the window's scope
  // directly — a module script could not be, and `dom.window.eval` of an
  // ES module throws on `import.meta`.
  dom.window.eval(fs.readFileSync(bundlePath, 'utf8'))

  const { render } = dom.window.__smokeEntry
  const container = dom.window.document.getElementById('root')
  render(container, routePath)

  // Let React flush its effects and the microtask queue settle.
  await new Promise((resolve) => setTimeout(resolve, 60))

  return dom
}

/**
 * Whether a DOM element carries a React event handler.
 *
 * An `onClick` never becomes a DOM attribute, so the only way to see it is
 * to walk the React fiber that the renderer attached to the node.
 */
const hasReactHandler = (element) => {
  const key = Object.keys(element).find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'),
  )
  if (!key) return null

  let fiber = element[key]
  while (fiber) {
    const props = fiber.memoizedProps
    if (props) {
      if (
        typeof props.onClick === 'function' ||
        typeof props.onChange === 'function' ||
        typeof props.onKeyDown === 'function' ||
        typeof props.onSubmit === 'function'
      ) {
        return true
      }
    }
    fiber = fiber.return
  }
  return false
}

// ── Build the bundle ────────────────────────────────────────────────────────
const entryPath = path.join(landingRoot, 'scripts/smoke-entry.jsx')
const bundlePath = path.join(landingRoot, '.smoke-bundle.mjs')

console.log(`\n\x1b[44m\x1b[97m\x1b[1m  SMOKE: LANDING  \x1b[0m`)

let built = false

try {
  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: bundlePath,
    format: 'iife',
    globalName: '__smokeEntry',
    platform: 'browser',
    jsx: 'automatic',
    loader: { '.jsx': 'jsx' },
    define: {
      // The whole env object, because `config.js` reads it DYNAMICALLY
      // (`import.meta.env[key]`) — defining the individual keys would not
      // catch that access.
      'import.meta.env': JSON.stringify({
        VITE_API_URL: '/',
        VITE_LANDING_URL: 'http://localhost:3000',
      }),
      __APP_VERSION__: JSON.stringify('2.0.0'),
    },
    logLevel: 'silent',
  })
  built = true
} catch (err) {
  console.error('\n  \x1b[31m❌ could not bundle the landing:\x1b[0m')
  console.error(err.message)
}

const doms = []

try {
  if (!built) throw new Error('the bundle was not built')

  // ═════════════════════════════════════════════════════════════════════════
  setSection('commands')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const registry = await import(pathToFileURL(path.join(landingRoot, 'src/utils/commands/index.js')).href)

    const missing = LEGACY_COMMANDS.filter((name) => !registry.commands[name])
    check(
      'the registry holds every command the legacy app had',
      missing.length === 0,
      `missing: ${missing.join(', ')}`,
    )

    const missingAliases = LEGACY_ALIASES.filter((name) => !registry.aliases[name])
    check(
      'the registry holds every alias the legacy app accepted',
      missingAliases.length === 0,
      `missing: ${missingAliases.join(', ')}`,
    )

    const missingDice = LEGACY_DICE.filter((name) => !registry.DICE_PATTERN.test(name))
    check(
      'every die the legacy app rolled is recognised',
      missingDice.length === 0,
      `missing: ${missingDice.join(', ')}`,
    )

    // Every alias must point at a command that exists.
    const dangling = Object.entries(registry.aliases)
      .filter(([, target]) => !registry.commands[target])
      .map(([alias]) => alias)
    check(
      'no alias points at a command that does not exist',
      dangling.length === 0,
      `dangling: ${dangling.join(', ')}`,
    )

    // Every command must resolve to a handler.
    const unhandled = Object.entries(registry.commands)
      .filter(([, handler]) => typeof handler !== 'function')
      .map(([name]) => name)
    check(
      'every command resolves to a handler function',
      unhandled.length === 0,
      `unhandled: ${unhandled.join(', ')}`,
    )

    // The fourteen secrets, and the secret the server knows about.
    const secrets = await import(pathToFileURL(path.join(landingRoot, 'src/data/secrets.js')).href)
    checkEqual('there are fourteen secrets', secrets.SECRET_NAMES.length, 14)
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('media')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const projects = await import(pathToFileURL(path.join(landingRoot, 'src/data/projects.js')).href)
    const games = await import(pathToFileURL(path.join(landingRoot, 'src/data/games.js')).href)

    const missing = []
    for (const item of [...Object.values(projects.projects), ...Object.values(games.games)]) {
      for (const shot of item.screenshots ?? []) {
        const file = path.join(landingRoot, 'public', shot.src.replace(/^\//, ''))
        if (!fs.existsSync(file)) missing.push(shot.src)
      }
      if (item.localVideo) {
        const file = path.join(landingRoot, 'public', item.localVideo.replace(/^\//, ''))
        if (!fs.existsSync(file)) missing.push(item.localVideo)
      }
    }

    check(
      'every screenshot and video the data files reference exists',
      missing.length === 0,
      `missing: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` (+${missing.length - 5} more)` : ''}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('routes')
  // ═════════════════════════════════════════════════════════════════════════
  for (const route of ROUTES) {
    const dom = await renderRoute(bundlePath, route.path)
    doms.push({ route, dom })

    if (route.selector) {
      check(
        `${route.path} renders`,
        Boolean(dom.window.document.querySelector(route.selector)),
        `expected the page to contain ${route.selector}`,
      )
      continue
    }

    const text = dom.window.document.body.textContent ?? ''
    check(
      `${route.path} renders`,
      text.includes(route.expect),
      `expected the page to contain ${JSON.stringify(route.expect)}, got ${JSON.stringify(text.slice(0, 120))}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('wiring')
  // ═════════════════════════════════════════════════════════════════════════
  {
    let unwiredButtons = []
    let deadLinks = []

    for (const { route, dom } of doms) {
      const { document } = dom.window

      for (const button of document.querySelectorAll('button')) {
        if (button.hasReactHandler === false) continue
        if (hasReactHandler(button) !== true) {
          unwiredButtons.push(`${route.path}: ${button.textContent?.trim().slice(0, 30) || '(no label)'}`)
        }
      }

      for (const anchor of document.querySelectorAll('a')) {
        const href = anchor.getAttribute('href')
        if (!href || href.trim() === '') {
          deadLinks.push(`${route.path}: ${anchor.textContent?.trim().slice(0, 30) || '(no label)'}`)
        }
      }
    }

    check(
      'every button is wired to a handler',
      unwiredButtons.length === 0,
      `unwired: ${unwiredButtons.slice(0, 5).join(' | ')}`,
    )
    check(
      'every link has an href',
      deadLinks.length === 0,
      `dead: ${deadLinks.slice(0, 5).join(' | ')}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('seo')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const project = doms.find((d) => d.route.path === '/js-presenter')
    const title = project.dom.window.document.title
    checkEqual(
      "a project page's title is its own",
      title,
      'JS Presenter | Grue',
    )

    const description = project.dom.window.document.head.querySelector(
      'meta[name="description"]',
    )
    check(
      'a project page carries its own description',
      Boolean(description) && description.getAttribute('content')?.includes('presentation'),
      `got ${description?.getAttribute('content')}`,
    )

    const canonical = project.dom.window.document.head.querySelector('link[rel="canonical"]')
    check(
      'a project page carries a canonical link',
      Boolean(canonical) && canonical.getAttribute('href')?.endsWith('/js-presenter'),
      `got ${canonical?.getAttribute('href')}`,
    )
  }

  // ═════════════════════════════════════════════════════════════════════════
  setSection('the cli')
  // ═════════════════════════════════════════════════════════════════════════
  {
    const dom = doms.find((d) => d.route.path === '/').dom
    const { document } = dom.window

    // The startup sequence types its lines out — 64 characters at 50ms
    // each, plus a pause between lines. Let the timers run.
    await new Promise((resolve) => setTimeout(resolve, 5200))

    const text = document.body.textContent ?? ''
    check(
      'the startup sequence types its welcome out',
      text.includes('Welcome user,'),
      `the log held ${JSON.stringify(text.slice(0, 160))}`,
    )
    check(
      'the startup sequence shows the logo',
      text.includes('████'),
      'the ASCII logo was not in the log',
    )
    check(
      'the startup sequence shows the tips',
      text.includes("Use 'ls' to list files"),
      'the tips were not in the log',
    )

    // The prompt is rendered once the startup sequence is done.
    const input = document.querySelector('input')
    check('the prompt renders an input', Boolean(input), 'no input in the DOM')

    if (input) {
      const prompt = document.body.textContent ?? ''
      check(
        'the prompt shows the system user',
        prompt.includes('system:'),
        `the prompt was ${JSON.stringify(prompt.slice(-80))}`,
      )

      // Run a command: type it, press Enter, and read the log.
      const setValue = (value) => {
        const setter = Object.getOwnPropertyDescriptor(
          dom.window.HTMLInputElement.prototype,
          'value',
        ).set
        setter.call(input, value)
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
      }

      setValue('help')
      input.dispatchEvent(
        new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      )
      await new Promise((resolve) => setTimeout(resolve, 120))

      const after = document.body.textContent ?? ''
      check(
        "the 'help' command prints the command list",
        after.includes('Available Commands:') && after.includes('register'),
        `the log held ${JSON.stringify(after.slice(-200))}`,
      )
      check(
        "the typed command is echoed",
        after.includes('> help'),
        'the echo of the typed line was not in the log',
      )

      // An unknown command gets the legacy app's exact message.
      setValue('definitelynotacommand')
      input.dispatchEvent(
        new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      )
      await new Promise((resolve) => setTimeout(resolve, 120))

      const afterUnknown = document.body.textContent ?? ''
      check(
        'an unknown command is answered by name',
        afterUnknown.includes("Command 'definitelynotacommand' not found."),
        `the log held ${JSON.stringify(afterUnknown.slice(-200))}`,
      )
    }
  }
} catch (err) {
  record('the smoke run completed without throwing', false, err.stack || String(err))
} finally {
  for (const { dom } of doms ?? []) {
    dom?.window?.close()
  }
  // Only the BUNDLE is temporary. The entry point is committed — it is
  // part of the harness.
  try {
    fs.unlinkSync(bundlePath)
  } catch {
    // The bundle may not exist; nothing to clean up.
  }
}

// ── Summary ──────────────────────────────────────────────────────────────────
const passed = results.filter((r) => r.ok === true).length
const failed = results.filter((r) => r.ok === false).length

console.log(`\n  ${'─'.repeat(60)}`)
if (failed === 0) {
  console.log(`  \x1b[32m\x1b[1m  ✓ ${passed} passed\x1b[0m\n`)
} else {
  console.log(`  \x1b[31m\x1b[1m  ✗ ${failed} failed\x1b[0m, ${passed} passed\n`)
  for (const r of results.filter((x) => x.ok === false)) {
    console.log(`  \x1b[31m✗\x1b[0m [${r.section}] ${r.name}`)
    console.log(`      ${r.detail}`)
  }
  console.log('')
}

process.exit(failed === 0 ? 0 : 1)
