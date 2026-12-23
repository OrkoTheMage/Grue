<div>
  <img src="landing/public/images/header.png" width="600" alt="Grue">
</div>

**Version 2.0.0** 

a command-line interface based personal website and portfoliofor **OrkoTheMage**.

## Tech stack

| Project | Stack | Dev Port | Purpose |
|---------|-------|----------|---------|
| `landing/` | React + Vite | 3000 | Primary Front-end |
| `server` | Express + MongoDB | 5000 | API |

Package manager: **Yarn**

<div>
  <img src="landing/public/images/divider.png">
</div>

## Installation

```bash
yarn install
yarn install:all
yarn dev
```

Before `yarn dev` can boot the server,  you'll need to create your local env files at the
repo root. Copy the committed [`.env.example`](.env.example) and fill in real values:

```bash
cp .env.example .env.dev
cp .env.example .env.prod
```

The server selects between these via `NODE_ENV` (set by the
`scripts/dev.js` wrapper). Both Vite apps point `envDir` at the
repo root and read whichever file the wrapper chose.

The file is shared by all three projects (server selects `.env.dev` or
`.env.prod` based on `NODE_ENV`; both Vite apps point `envDir` at the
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
│
│
├── scripts/             # Repo-root tooling
│
│
├── server/              # API server (Express + MongoDB, port 5000)
│   └── src/
│       ├── index.js          # app bootstrap: middleware, routes, listen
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
| `pages/`    | both    | Route-level components. Page-specific styled components live at the top, then a default export with hook calls → clean JSX return |
| `sections/` | both    | Page-level shells composed of `ui/` primitives (landing: `Hero`, `Navbar`, `Footer`; portal: `AppShell`, `AuthShell`) |
| `ui/`       | both    | Reusable primitives. Must be generic — no project-specific knowledge |
| `content/`  | portal  | Mid-sized app-aware pieces — not generic enough for `ui/`, not page-scale enough for `sections/` |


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
| `hooks/`    | both  | Page-level behavior (state + effects). Each page consumes a small number of focused hooks |
| `context/`  | portal  | Cross-cutting providers (Auth, Theme, Toast, Messages) |
| `utils/`    | portal  | Pure helpers (formatters, validators, permission calculators) |
| Others      | both    | `modals/` (reusable dialogs), `content/` (mid-sized app-aware pieces), `styles/` (design tokens) |

<div>
  <img src="landing/public/images/divider.png">
</div>

## Scripts

### dev ([`dev.js`](/scripts/dev.js))

Boots all three projects (landing + portal + server) under one terminal, defaulting to `.env.dev`. `yarn dev:prod` is shorthand for `--env=prod` and points the server at the prod DB.

The wrapper handles the non-obvious plumbing:

- Maps `--env=dev|prod` → `NODE_ENV=development`/`production` so `server/src/config.js` picks the right env file
- Passes `--mode dev|prod` to each Vite app — both configs set `envDir: '../'`, so the same env file is shared across all three

```bash
yarn dev                # all three, .env.dev
yarn dev:prod           # all three, .env.prod (prod DB)

PORT=5050 yarn dev      # override server port; Vite proxies follow
```

For per-project boots (`yarn dev:landing` / `dev:portal` / `dev:server`), see [Installation](#installation) above.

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
2. Squash-merge `dev` into `main` with version tag
3. Fast-forward `dev` to `main`
4. Delete feature branch

> FORMAT: `MAJOR.MINOR.PATCH` (e.g., `v1.1.1`)

<div>
  <img src="landing/public/images/divider.png">
</div>

### Environment Variables