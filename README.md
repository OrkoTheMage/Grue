# Grue

**Version 2.0.0** — a command-line interface based personal website and portfolio
for **OrkoTheMage**.

Grue is a personal site that behaves like a terminal. You type commands; the site
answers. Projects, games and a resume are reachable the way you'd reach them in
a shell — `ls`, `cd`, `cat`, `open` — and the whole thing is served by a
monorepo that follows the house `PROJECT-CONVENTIONS.md`.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React 18 + Vite 5** | Fast HMR, small production builds, a real CSS-in-JS escape hatch |
| Styling | **`@emotion/styled`** + `@emotion/react` | Theme-able, prop-based variants, no global namespace pollution |
| Icons | **`lucide-react`** | Tree-shakable, one stroke style |
| Routing | **`react-router-dom` 7** | De-facto standard |
| HTTP | Native `fetch` in `landing/src/api.js` | One typed wrapper, no axios lock-in |
| Backend | **Node.js + Express 4** | Minimal surface, plays well with `node --watch` |
| Database | **MongoDB via Mongoose 8** | Schema-validated documents |
| Auth | **`jsonwebtoken` + `bcryptjs`**, httpOnly cookie | Stateless token, no session store to operate |
| Security | **`helmet`** + **`cors`** allowlist + **`express-rate-limit`** + **`express-validator`** | Sensible defaults, an allowlist instead of `*` |
| Package manager | **Yarn 1 (classic)**, no workspaces | One lockfile per sub-project; smaller blast radius |
| Frontend hosting | **Vercel** (root: `landing/`) | Zero-config Vite, preview deploys per PR |
| Backend hosting | **Railway** (root: `server/`) | Nixpacks auto-detects Node; managed Mongo addon available |
| Database hosting | **MongoDB Atlas** — one cluster, `/dev` and `/prod` databases | Free tier, one cluster to reason about |

**Grue does not and will not deal with email.** No SMTP, no Mailpit, no
transactional mail, no DKIM. See `PROJECT-CONVENTIONS.md` §13.

`PROJECT-CONVENTIONS.md` is **gitignored**, matching the house pattern: it is
a local working copy of a shared template with grue's §13 filled in, and the
durable rules live in the owning files' doc-comments and in this README.

---

## Project structure

```
grue/
├── landing/                  # the public site. The CLI IS the landing page.
│   ├── public/               # static assets (media for the project/game pages)
│   ├── scripts/prerender.mjs # build-time prerender of the content routes
│   └── src/
│       ├── components/
│       │   ├── ui/           # reusable primitives — no project vocabulary
│       │   ├── sections/     # page-level shells
│       │   ├── seo/          # <SEO /> component
│       │   └── mobile/       # the touch device's file tree
│       ├── pages/            # one file per route
│       ├── hooks/            # one hook per concern
│       ├── context/          # cross-cutting providers
│       ├── utils/            # the command registry + pure helpers
│       ├── styles/           # colors.js, typography.js, breakpoints.js, animations.js
│       ├── data/             # static content — projects, games, tag colours
│       ├── api.js            # the only HTTP entry point
│       ├── config.js         # frozen env reader; throws on a missing var
│       ├── App.jsx           # <Routes>
│       └── main.jsx          # ReactDOM root
├── server/                   # the API
│   └── src/
│       ├── index.js          # app bootstrap: middleware, routes, listen
│       ├── config.js         # frozen env reader; loads .env.<NODE_ENV>
│       ├── models/           # Mongoose schemas
│       ├── routes/           # Express routers, one per resource
│       ├── middleware/       # auth, CSRF
│       └── utils/            # side-effecting and pure helpers
├── scripts/
│   ├── dev.js                # the dev wrapper
│   └── smoke-*.mjs           # the smokes
├── .env.example              # the canonical env-var contract
├── package.json              # root — version controller + dev wrapper
├── PROVISIONING.md           # the deployment runbook
└── PROJECT-CONVENTIONS.md    # local working copy, §13 filled in (gitignored)
```

---

## The commands

Type `help` inside the terminal for the short list and `helpmore` for the
rest. The full set:

| | |
|---|---|
| **Account** | `register` · `login` · `logout` · `stats` · `whoami` · `whoareyou` |
| **Terminal** | `clear` (`c`) · `echo` · `help` · `helpmore` · `reboot` · `time` · `version` · `ps` · `kill` · `df` (`du`, `top`) |
| **Filesystem** | `ls` · `cd` · `pwd` · `cat` · `open` |
| **Curiosity** | `coinflip` · `d4` `d6` `d8` `d10` `d12` `d20` · `hello` (`hey`, `hi`) · `joke` · `magic8ball` · `passwordgen` |
| **Secrets** | fourteen of them, hidden across `direction` (`e`, `n`, `s`, `w`) · `examine` · `inventory` · `sudo` · `wait` · `xyzzy` · `light` · `man` · `rm` · `touch` · `mkdir` · `cp` · `df` · `help` |

`login` and `register` are interactive — they prompt for a username, then a
password, then the password again. Passing a username on the command line
skips the first prompt.

---

## Installation

```sh
yarn install:all      # root + landing + server
```

## Running it

```sh
yarn dev              # loads .env.dev
yarn dev:prod         # loads .env.prod — talks to the production database
```

The wrapper boots both sub-projects, pre-flights the ports, and prints which
database and which ports you are about to hit before anything connects.

| | |
|---|---|
| Landing | http://localhost:3000 |
| API | http://localhost:5000 |
| API → landing | `/api/*` on the landing's own origin, forwarded by the Vite dev proxy |

---

## Environment variables

The canonical contract is **`.env.example`**. Copy it to `.env.dev` and
`.env.prod` and fill in real values — `scripts/dev.js` picks the file based on
`--env=dev|prod`, and both sub-projects read it (Vite via `envDir: '../'`).

| Variable | Read by | Meaning |
|---|---|---|
| `NODE_ENV` | server | `development` \| `production`. Picks the env file. |
| `PORT` | server | The port the API binds. Railway injects it in prod. |
| `MONGODB_URI` | server | Connection string. One cluster; the `/dev` and `/prod` path segments select the database. |
| `JWT_SECRET` | server | Signs the session token. 64+ random characters. |
| `API_URL` | server | The API's own public URL. |
| `LANDING_URL` | server | The landing's canonical public URL. |
| `ALLOWED_ORIGINS` | server | Comma-separated CORS allowlist. Must contain `LANDING_URL`. |
| `VITE_API_URL` | landing | `/` means "same-origin" — call `/api/*` on your own origin. |
| `VITE_LANDING_URL` | landing | The landing's canonical public URL. |

**`VITE_API_URL=/`** is the same value in every environment, and does not
change when the landing moves to `grue.sh`. The browser only ever talks to its
own origin; a server-side hop carries the request to the API — the Vite dev
proxy in development, the Vercel rewrite in production. That keeps the session
cookie first-party, which is what makes it survive Safari.

---

## Deployment

| App | Host | Root | Auto-deploy branch |
|---|---|---|---|
| Landing | Vercel | `landing/` | `main` |
| API | Railway | `server/` | `main` |
| Database | MongoDB Atlas | — | — |

`landing/vercel.json` forwards `/api/*` to the API; the SPA fallback is the
second rule, so the API rule is matched first.

**The full provisioning checklist — Atlas, Railway, Vercel, Cloudflare, DNS —
is in [`PROVISIONING.md`](./PROVISIONING.md).**

---

## The smokes

```sh
yarn smoke:landing    # renders every route, walks every element
yarn smoke:server     # the auth + stats + secrets round-trip, against Mongo
```

Both are **self-contained** — no database, no running server, no browser, no
setup. `smoke:server` starts an ephemeral MongoDB and boots the real API
in-process; `smoke:landing` bundles the app with esbuild and renders it in
JSDOM. They work on a fresh clone.

`smoke:server` can also run against a deployed API:

```sh
MONGODB_URI='<the prod connection string>' \
  yarn smoke:server --url=https://grue-api.up.railway.app
```

---

## License

Private project. All rights reserved.
