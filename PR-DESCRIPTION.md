# PR — Grue v2: the total rebuild

**Branch:** `feature/rebuild` → `dev` → `main`
**Version:** 2.0.0

Rebuilds grue as a monorepo that follows the house `PROJECT-CONVENTIONS.md`:
a `landing/` frontend and a `server/` backend, sharing a root that is the
version controller and the dev wrapper.

---

## What it is

A personal site that behaves like a terminal. You type commands; the site
answers. The projects, the games and the resume are reachable the way you
would reach them in a shell — `ls`, `cd`, `cat`, `open`.

The rebuild is about **structure**, not product. Every command, every secret,
every counter, every page and every word of output the legacy site had is
still here — and the parity contract is now a *check* rather than a promise:
the landing smoke walks the command registry and fails if a command or an
alias has gone missing.

## The shape

```
grue/
├── landing/      React 18 + Vite 5 + react-router-dom 7. The CLI IS the landing page.
├── server/       Express 4 + Mongoose 8. JWT in an httpOnly cookie.
├── scripts/      dev.js (the wrapper) + the two smokes
└── package.json  root — version controller + dev wrapper
```

## The decisions worth reading about

**The landing and the API are the same origin to the browser.** `VITE_API_URL=/`
means the landing calls `/api/*` on *its own* origin, and a server-side hop
carries the request to the API — the Vite dev proxy in development, the
Vercel rewrite in production. That keeps the session cookie first-party,
which is what makes it survive Safari's third-party-cookie purge, and it means
the site works unchanged at `grue.vercel.app` and at `grue.sh` with no
rebuild. `landing/vercel.json` and `landing/vite.config.js` both map
`/api/:path*` to the API's own `/api/:path*`, so no hop can disagree about
the path.

**The command registry replaced a 638-line switch.** Each command is now one
function in its own file, taking a context and writing to the log through it.
The handlers import no React and render no JSX. The command set became data,
which is what let the smoke check it.

**The log is data, not JSX.** Entries are `{text, tone}`, `{segments}` for a
line of mixed colours, or `{text, tone, href}`. `ui/LogLine.jsx` renders them,
which is what let the smoke type a command and read what it printed.

**Prerendering.** The build drives a real headless browser through every
public route and writes the mounted HTML back to `dist/<route>/index.html`,
so each project page ships its own title, description, OG tags, canonical
link and body content. The same pass **fails the build** on an uncaught error
or a console error — the one place a real browser loads every route.

**The smoke suite is self-contained.** `smoke:server` starts an ephemeral
MongoDB and boots the real API in-process; `smoke:landing` bundles the app
with esbuild and renders it in JSDOM. No database, no server, no browser, no
setup — they work on a fresh clone.

**Grue does not deal with email.** No SMTP, no Mailpit, no Resend, no DKIM.
That is a standing constraint, recorded in §13.

## The behaviour changes (six, all deliberate)

| Change | Why |
|---|---|
| Touch detection uses `navigator.maxTouchPoints`, not `'ontouchstart' in window` | `'ontouchstart' in window` is not a reliable touch test — the property is in the `GlobalEventHandlers` mixin, so every browser has it. The legacy check used it **alone**, so a browser that defines it served the whole site the mobile file tree instead of the CLI. |
| An unknown slug renders the 404 page | `/:slug` matches every single segment, so the catch-all could never catch one. |
| `window.open` carries `noopener,noreferrer` | The legacy gave the new tab a reference to the opener. |
| A secret's local state updates even when the server says it was already recorded | The legacy left it untouched, so re-running the command re-posted every time. |
| The `joke` command goes through `GET /api/joke` | The legacy fetched from a third party **directly from the browser**, handing the visitor's IP over on every invocation. The API proxies it now, with a rate limit and a timeout. |
| The version is injected from the root `package.json` | The legacy had it in two places — the package.json and a hardcoded `Grue.sh v1.1.3` — and they drifted. |

## Security, closed

- **There was no session.** The legacy API returned a `userId` the client
  discarded; "logged in" was a username string in React state, and a refresh
  lost it. There is a JWT in an httpOnly cookie now, and the client asks the
  server who it is (`GET /api/auth/me`).
- **`/api/userStats` was unauthenticated.** It took a `username` and would
  read or advance *anyone's* stats and secrets. No route accepts an account
  name now — identity comes from the session.
- **A login for a name that does not exist returned faster than one for a name
  that does**, which was enough to enumerate every account. The comparison is
  against a throwaway hash either way now.
- **bcryptjs truncates at 72 bytes**, so two different long passwords would
  open the same account. The limit is enforced, in bytes.
- `name` carries a unique index. Nothing stopped two accounts sharing a name.
- A CSRF double-submit, a rate limiter on the auth routes, `helmet`, a CORS
  allowlist, and `Cache-Control: no-store` on every `/api` response.

## Verification

```
yarn smoke:server   ✓ 64 passed
yarn smoke:landing  ✓ 30 passed
yarn build          ✓ built, 8 routes prerendered, no console errors
yarn dev            ✓ both boot; the API reaches real Atlas
```

Both smokes are green, the build is green, and the whole stack was exercised
end to end against the live Atlas cluster through the landing's proxy —
register → me → stats → secret → logout.

The legacy Next.js app was removed in the last commit. The fallback is a
Vercel rollback rather than a runnable copy: rolling the deployment back to
the last commit with the old structure restores it exactly, because Vercel
rebuilds from that commit.

## Not in this PR

- The **Vercel** and **Railway** project settings (root directory, env vars)
  and the DNS — see `PROVISIONING.md`.
- **Per-project OG images.** The prerender gives each route correct titles,
  descriptions and tags; distinct share-card images would be new design work.
- The **Atlas user permissions** are still broad — both users can write to
  both databases. Scoping them is a two-minute change in the Atlas UI and is
  recorded in `PROVISIONING.md`.
