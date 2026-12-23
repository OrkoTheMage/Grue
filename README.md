<div>
  <img src="landing/public/images/header.png" width="600" alt="Grue">
</div>

**Version 2.0.0** 

a command-line interface based personal website and portfolio for **OrkoTheMage**.

## Tech stack

| Project | Stack | Dev Port | Purpose |
|---------|-------|----------|---------|
| `landing/` | React + Vite | 3000 | Primary Front-end |
| `server/` | Express + MongoDB | 5000 | API |

Package manager: **Yarn**

<div>
  <img src="landing/public/images/divider.png">
</div>

## Installation

```bash
yarn install:all   # installs the root, landing/ and server/ in one go
yarn dev
```

> `install:all` runs `yarn install` at the root and then in `landing/` and
> `server/`. Each sub-project tracks its own lockfile; the root one is
> gitignored.

Before `yarn dev` can boot the server,  you'll need to create your local env files at the
repo root. Copy the committed [`.env.example`](.env.example) and fill in real values:

```bash
cp .env.example .env.dev
cp .env.example .env.prod
```

The server selects between these via `NODE_ENV` (set by the
`scripts/dev.js` wrapper). The landing points `envDir` at the
repo root and reads whichever file the wrapper chose.

The file is shared by both projects (the server selects `.env.dev` or
`.env.prod` based on `NODE_ENV`; the landing points `envDir` at the
repo root).

- **`.env.dev`** — local development values.
- **`.env.prod`** — reference / production-side script use. Real values live
  on Railway and Vercel

> NOTE: See [Environment Variables](#environment-variables) below for the full contract per project.

### Switching env at boot

```bash
yarn dev          # default — loads .env.dev for all three (dev DB)
yarn dev:prod     # loads .env.prod for all three (prod DB, prod URLs)
```

<div>
  <img src="landing/public/images/divider.png">
</div>

## Project structure

```
grue/
├── landing/             # Public Site (React + Vite, port 3000)
│   ├── public/               # static assets (media for the project/game pages)
│   ├── scripts/prerender.mjs # build-time prerender of the content routes
│   ├── src/
│       ├── main.jsx           # React root — router + providers
│       ├── App.jsx            # the route table
│       ├── api.js             # the single HTTP entry point
│       ├── config.js          # frozen env reader (VITE_* vars)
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
│       └── data/             # static content — projects, games, tag colours
│
│
├── scripts/             # Repo-root tooling
│   ├── dev.js              # the dev wrapper — env selection, ports, banner
│   ├── smoke-landing.mjs   # the landing's smoke test
│   └── smoke-server.mjs    # the API's smoke test
│
├── server/              # API server (Express + MongoDB, port 5000)
│   └── src/
│       ├── index.js          # app bootstrap: connect to Mongo, then listen
│       ├── config.js         # frozen env reader; loads .env.<NODE_ENV>
│       ├── models/           # Mongoose schemas
│       ├── routes/           # Express routers, one per resource
│       ├── middleware/       # auth, CSRF
│       └── utils/            # side-effecting and pure helpers
│
│
└── package.json        # Primary package.json (Version Controller)
```

---

### Style Component Conventions
**Folders that produce visual UI. Each layer wraps the next.**

| Folder      | Project | Purpose |
|-------------|---------|---------|
| `pages/`    | landing | Route-level components. Page-specific styled components live at the top, then a default export with hook calls → clean JSX return |
| `sections/` | landing | Page-level shells composed of `ui/` primitives (`TerminalShell`, `ProjectShell`) |
| `ui/`       | landing | Reusable primitives. Must be generic — no project-specific knowledge |


Page-level components rule: Each file in `pages/` or `sections/` should contain _only_
- Imports
- page-specific `styled-components` (the ones that can't be promoted to `ui/`)
- a default export with **hook calls → clean JSX return**

If you find yourself writing a non-styled component, useEffect logic, a
helper function, or a state mutation inside a page, move it to
`hooks/`, `utils/`, or `context/` first.

### Logical Component Conventions
**Folders that produce behavior. Nothing in here renders JSX on its own.**

| Folder      | Project | Purpose |
|-------------|---------|---------|
| `hooks/`    | landing | Page-level behavior (state + effects). Each page consumes a small number of focused hooks |
| `context/`  | landing | Cross-cutting providers (`AuthContext`) |
| `utils/`    | landing | Pure helpers (formatters, validators) and the command registry |
| Others      | both    | `modals/` (reusable dialogs), `content/` (mid-sized app-aware pieces), `styles/` (design tokens) |

<div>
  <img src="landing/public/images/divider.png">
</div>

## Scripts

### dev ([`dev.js`](scripts/dev.js))

Boots both projects (landing + server) under one terminal, defaulting to `.env.dev`. `yarn dev:prod` is shorthand for `--env=prod` and points the server at the prod DB.

The wrapper handles the non-obvious plumbing:

- Maps `--env=dev|prod` → `NODE_ENV=development`/`production` so `server/src/config.js` picks the right env file
- Passes `--mode dev|prod` to Vite — the landing's config sets `envDir: '../'`, so the same env file is shared by both projects
- Pre-flight-checks that port 3000 and the server port are free, so a busy port fails loudly instead of silently re-allocating and orphaning the Vite proxy
- Resolves the server port up front and injects `PORT` into every child's environment, so the landing's `/api` proxy always targets the port the server actually bound

```bash
yarn dev                # both, .env.dev
yarn dev:prod           # both, .env.prod (prod DB)

PORT=5050 yarn dev      # override server port; Vite proxies follow
```

For per-project boots (`yarn dev:landing` / `yarn dev:server`), see [Installation](#installation) above.

<div>
  <img src="landing/public/images/divider.png">
</div>

## Versioning

| Branch | Purpose |
|--------|---------|
| `feature/[feature-name]` | Feature development |
| `dev` | Integration, testing |
| `main` | Production releases |

### Release Flow
1. Create feature branch → merge to `dev`
2. Update version controllers (`package.json` + `README.md`)
3. Squash-merge `dev` into `main` with version tag
4. Fast-forward `dev` to `main`
5. Delete feature branch

> FORMAT: `MAJOR.MINOR.PATCH` (e.g., `v1.1.1`)

<div>
  <img src="landing/public/images/divider.png">
</div>

## Environment Variables

Every variable listed below is read by the code. NODE_ENV and PORT fall back to 'development' / 5000 so a bare node src/index.js cannot boot against the production database — Railway and scripts/dev.js set both explicitly. The full contract lives in .env.example.

| Project | Environment Variables |
|---------|------------------------|
| Vercel: Landing | `VITE_API_URL`, `VITE_LANDING_URL` |
| Railway: API (`server/`) | `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `API_URL`, `LANDING_URL`, `ALLOWED_ORIGINS` |
| Repo tooling (`scripts/`) | `PORT` (read by `dev.js`), `MONGODB_URI` + `JWT_SECRET` (read by `smoke:server`, remote mode only) — read only by the tooling; not read by any deployed app |

The API uses one set of variable names in every environment. NODE_ENV, not the host, is what splits dev from prod: `server/src/config.js` loads `.env.dev` or `.env.prod` from the repo root based on it, and `landing/vite.config.js` sets `envDir: '../'` so both projects read the same file.

Two contracts beyond the list itself:

- `ALLOWED_ORIGINS` must contain `LANDING_URL` — the server smoke asserts it.
- `VITE_API_URL=/` means same-origin. The browser calls `/api/…` on the landing's own origin; the Vite dev proxy (locally) and the Vercel rewrite (in production) carry it to the API.

NOTE: Each project owns its own `config.js` which is its own processor for envs.
