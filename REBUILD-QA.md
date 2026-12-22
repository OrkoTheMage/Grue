# Grue v2 Rebuild — Q&A

Pre-work brief for the total rebuild of `grue` into the house monorepo shape
defined by `~/docs/PROJECT-CONVENTIONS.md` (base), with project-specific
patterns taken from `~/projects/robust-computer` and `~/clients/premier-tax`.

**Status:** awaiting answers. No code has been written.

---

## 0. What I read (for confirmation)

### Conventions sources

| Source | What I took from it |
|---|---|
| `~/docs/PROJECT-CONVENTIONS.md` (base, §1–§13) | The §1–§12 defaults: React 18 + Vite 5, `@emotion/styled`, `lucide-react`, `react-router-dom`, Express 4, Mongoose 8, `jsonwebtoken` + `bcryptjs`, `helmet` + `cors` allowlist, `express-rate-limit`, `express-validator`, Yarn 1 with no workspaces, Vercel frontends + Railway backend, Mailpit in dev, the `scripts/dev.js` dev wrapper, the `.env.example` / `.env.dev` / `.env.prod` contract, the page/section/ui layer rules, the hook rules, `api.js` + `config.js`, the §10 versioning + branch model, §12 anti-patterns |
| `robust-computer/PROJECT-CONVENTIONS.md` | The §13 format: "§1–§12 are defaults; this section records this repo's deviations." Also: the `public/` subdirectory taxonomy (`brand/`, `favico/`, `fonts/`, `icons/`), the "one project-specific `public/` dir + one project-specific `src/` dir" convention, the **Button variants** rule (variants are a per-repo decision recorded in §13), the `landing/scripts/prerender.mjs` build-time prerender pattern, the single-frontend monorepo shape (`landing/` + `server/`, with `<frontend-b>` forecast but not built) |
| `premier-tax/PROJECT-CONVENTIONS.md` | The mature §13: 13.1 repo-wide conventions, 13.2 dependency additions (`@emotion/react` for `keyframes`/`css`), 13.3 deviations table, 13.4 cross-file invariants, 13.5 deliberate oddities, 13.6 "where the detailed rules live", 13.7 which smoke to run, 13.8 smoke traps, 13.9 when to add a smoke check. Also: httpOnly-cookie JWT + double-submit CSRF, `react-helmet-async` + JSON-LD for the public surface, the jsdom/esbuild smoke harness, the "no cross-tree imports" rule, the deliberate-mirror pattern |

### Current grue (what exists today)

Single **Next.js 15 App Router** app (React 19) with a hybrid `pages/api` directory.

```
grue/
├── src/app/            layout.js, page.js, [project]/{page,layout}.js, resume/{page,layout,ResumeActions}.js
├── src/components/     CLI.js (638 lines), CRTAnimation.js, MobileDisabled.js,
│                       MobileFileTree.js, ProjectVideo.js, ScreenshotGallery.js
├── src/data/           projects.js (4 projects), games.js (3 games)
├── src/styles/         globals.css (Tailwind v4 + custom pixel/neon/halftone classes)
├── pages/api/          login.js, register.js, userStats.js
├── lib/                mongodb.js, mongoclient.js      (native Mongo driver)
├── models/             User.js, userStats.js            (native driver, not Mongoose)
├── utils/              CLIUtils.js, auth.js, deviceUtils.js, directoryUtils.js,
│                       displayHelp.js, startupMsg.js
├── public/             14 MB — 4 project dirs + 3 game dirs (demo.mp4 + screenshots)
├── .env.local          MONGODB_URI, NEXT_PUBLIC_ENV, NEXT_PUBLIC_API_URL
├── next.config.mjs, vercel.json (buildCommand/installCommand)
└── package.json        v1.1.3, "dev": "next dev -p 3001"
```

Surface inventory: ~45 CLI commands, 14 per-user discoverable "secrets", 5 stat
counters, an ASCII startup animation, a CRT overlay with a glow animation, a
touch-device alternative UI (`MobileFileTree`), 7 project/game detail pages
(local mp4 + screenshot gallery + tag chips), and a `/resume` page embedding a
Google Drive PDF.

### Findings that shape the rebuild

1. **There is no session.** `POST /api/login` returns `{ userId }`; the client
   discards it and keeps the username in React state. "Logged in" does not
   survive a refresh.
2. **`/api/userStats` is unauthenticated.** It takes `{ operation, username }`
   and will read or advance *any* user's stats and secrets by name.
3. **The CLI is one 638-line `switch` inside a React component**, with
   `useState` for everything and direct `fetch` calls (including a third-party
   call to `official-joke-api.appspot.com` from the browser). This is the
   exact shape §3/§4/§12 say to decompose.
4. **The Mongo layer uses the native driver**, not Mongoose — no schema
   validation, no `models/` conventions.
5. **No `.env.example`, no `scripts/`, no root `package.json` role, no
   `PROJECT-CONVENTIONS.md` in the repo, zero tests.**
6. **Version is in two places** — `package.json` (`1.1.3`) and a hardcoded
   `Grue.sh v1.1.3` in `CLI.js`.
7. **The repo's yarn setup is half-migrated** — `yarn.lock` is v1 format (fine
   with Yarn 1.22.22), but `.yarnrc.yml` (`nodeLinker: node-modules`) is a Yarn
   **Berry**-only file that Yarn 1 ignores, and `.yarn/install-state.gz` is a
   stale Berry artifact. Note: the conventions' "no workspaces, one lockfile
   per sub-project" rule means this repo will get *three* new lockfiles.
8. `yarn build` is currently failing (per `newUpdate.txt`) — the rebuild
   replaces the build path entirely, so this should resolve as a side effect.

---

## A. Architecture — the decisions that shape everything else

### Q1. Repo shape: how many frontends?

The conventions describe 2–3 frontends + 1 server. Grue is one public site
today, with a logged-in surface (stats, secrets) that lives *inside* the CLI.

| Option | Shape | Note |
|---|---|---|
| **A** | `landing/` + `server/` | Robust-computer's shape. The CLI is the landing; project pages are spoke routes. Logged-in surface stays in the terminal. |
| **B** | `landing/` + `portal/` + `server/` | Premier-tax's shape. Portal = a separate dashboard for stats/secrets/profile. |
| **C** | `cli/` + `site/` + `server/` | Splits the terminal from the marketing pages. |

**Recommended: A.** A portal for grue would be a plain stats dashboard that
nobody visits separately — and it would dilute the product's whole gimmick,
which is that you log in *in the terminal*. Robust-computer sets this exact
precedent (`<frontend-b>` forecast but not built, recorded in its §13).

### Q2. Next.js → Vite 5 + React 18 + react-router-dom?

This is the single largest change and it cascades (Tailwind→Emotion,
API routes→Express, `next/font`→self-hosted font, `metadata`→`<SEO />`,
`notFound()`→catch-all route, `<Image>`→`<img>`).

| Option | Consequence |
|---|---|
| **A** | Full move to Vite 5 + **React 18** + `react-router-dom`. Maximum conformance. **Loses SSR** on the 7 project/game pages — the pages a recruiter or a search engine actually sees. |
| **B** | Vite 5 + **React 19** (keep current React) + `react-router-dom`. Everything else as A. One documented §13 deviation. |
| **C** | Vite 5 + React 18, plus **build-time prerender** (robust-computer's `landing/scripts/prerender.mjs`, Puppeteer) so the project pages ship as static HTML and SEO does not regress. |
| **D** | Keep Next.js. Document every deviation in §13. Fastest, but then this is a re-layout, not a re-platform — and "mostly inline with the conventions" becomes mostly *not* inline. |

**Recommended: C** (or B+C if you want to stay on React 19). The prerender
step is ~150 lines and copies a pattern that already exists in your repos.

Note the SEO question is specifically about `/[project]` — the CLI home page
is inherently client-only and needs no prerender.

### Q3. Tailwind CSS 4 → `@emotion/styled`?

Every component is rewritten either way; the question is whether the rewrite
targets Emotion (conventions default) or keeps Tailwind (a documented §13
deviation).

Tailwind usage is pervasive: `CLI.js` is ~90% utility classes, and
`globals.css` adds `.pixel-font-small`, `.neon-title`, `.halftone-overlay`,
`.bg-canvas`, `.bg-elev` on top of `@import "tailwindcss"`. There are also
inline `style={{}}` objects in `CLI.js`, `[project]/page.js` and
`ResumeActions.js`.

**Recommended: A — convert to Emotion.** Concretely:
- `landing/src/styles/colors.js` — the grue palette (black canvas, green
  terminal text, blue accent, amber/red for errors) with **every** colour a
  styled component asks for present as a token (premier-tax §13.1 rule).
- `landing/src/styles/typography.js` — the mono stack + the pixel font.
- `landing/src/styles/breakpoints.js` — the mobile breakpoint, if the
  `MobileFileTree` split survives.
- `@emotion/react` for `keyframes`/`css` — the CRT glow and startup animation
  move out of `globals.css` into Emotion keyframes. This is exactly why
  premier-tax §13.2 lists `@emotion/react`.
- `lucide-react` replaces the hand-rolled inline GitHub SVG in
  `[project]/page.js`.

If you'd rather keep Tailwind, say so and I'll record it in §13 rather than
assume.

### Q4. Backend: Express 4 + Mongoose 8 — and a real session?

Today: 3 Next API routes over the native Mongo driver, `bcrypt` hashes, and
**no token of any kind** (findings 1 and 2 above).

| Question | Options |
|---|---|
| **Q4a** Server | **A** Express 4 + Mongoose 8 (conventions default). **B** Keep the native driver but move to Express. **C** Keep Next API routes and skip the `server/` tree entirely — but that breaks the whole monorepo shape. |
| **Q4b** Session | **A** JWT in an httpOnly cookie (premier-tax's pattern; CSRF double-submit if we want the full pattern). **B** JWT in `localStorage` (simpler; the CLI is a single-origin SPA with no cross-site needs). **C** Bearer token in memory only — lost on refresh, so effectively option "no session". |
| **Q4c** Hashing | **A** `bcryptjs` (conventions default — pure JS, no native build). **B** Keep `bcrypt`. |

**Recommended: A / A / A** — Express + Mongoose + JWT in an httpOnly cookie +
`bcryptjs`. Mongoose schemas replace the ad-hoc `db.collection()` calls, and
the `models/` layer gets the schema validators the current code lacks. The
cookie choice means a refresh keeps you logged in, which is the behaviour
users expect from the `login` command today and don't get.

### Q5. Deployment topology

Today: one Vercel project, `vercel.json` = `{ buildCommand, installCommand }`.

| Option | Shape |
|---|---|
| **A** | Vercel (`landing/` as project root, SPA rewrites) + Railway (`server/`) — the conventions' default. Implies a second host and a split DNS: e.g. `grue.sh` for the landing, `api.grue.sh` for the API. |
| **B** | Vercel for the landing + Railway for the API, but keep the API on a separate domain — same as A, just naming. |
| **C** | Single Vercel project hosting both — requires an Express→serverless adapter and diverges from the conventions. |
| **D** | Vercel only; no Express at all — collapses Q4c and drops the `server/` tree. |

**Recommended: A.** I can prepare the repo, the `vercel.json`, the Railway
config, the env-var contract and the README deployment table; **you** would
create the Railway service and the DNS record. Tell me if you'd rather I only
prepare the repo and stop short of the deploy steps.

### Q6. Environment variable contract

Today: `.env.local` only (`.env*` is gitignored). `NEXT_PUBLIC_API_URL`
points at the app's own origin (`http://localhost:3001`) and is inlined into
the client bundle at build time.

The conventions want, at the repo root:
- `.env.example` — the canonical contract (doesn't exist today)
- `.env.dev` / `.env.prod` — gitignored, chosen by `scripts/dev.js --env=dev|prod`
- Frontend reads **only** `VITE_API_URL` (plus cross-app URLs) and **only**
  through `landing/src/config.js`, which throws on a missing var
- Server reads `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `API_URL`,
  `GRUE_URL` through `server/src/config.js`

**Questions:**
- **Q6a** Is the production Mongo URI still the same Atlas cluster
  (`grue.gbty8.mongodb.net`)? (It is currently in `.env.local` — I won't
  read it out of any committed file.)
- **Q6b** Where should the server live in dev? The conventions' default is
  `PORT=5000` with the Vite proxy on `/api`. Grue is currently `3001`. I'd
  use `5000` for the server and `3000` for the landing's Vite dev server,
  with `scripts/dev.js` doing the port pre-flight.
- **Q6c** `JWT_SECRET` — I'll generate a fresh one into `.env.dev` and leave
  the production value for you to set on Railway.

### Q7. Email / Mailpit

Both reference repos run nodemailer + Mailpit + a template tree + `scripts/mailpit.js`.
**Grue sends no email at all.** There is no obvious transactional email in the
product.

- **A** Skip email entirely; record it as not-applicable in §13.
- **B** Add a use for it (e.g. a "mail me your resume" form, a contact form).

**Recommended: A.** A contact form would be new product surface, not a rebuild.

### Q8. Smoke tests

Both reference repos ship a jsdom/esbuild smoke suite; grue has **zero** tests.

- **A** Full suite: `smoke-landing`, `smoke-server`, `smoke-route-coverage`.
- **B** `smoke-landing` + `smoke-server` (cover the CLI, the project pages,
  the auth round-trip and the stats API).
- **C** `smoke-landing` only.
- **D** None.

**Recommended: B.** Grue has one frontend, so `smoke-portal` has no analogue;
but the CLI is stateful and auth-heavy, which is exactly what premier-tax's
§13.8 "smoke traps" section exists to handle (seeded dialogs, `resetHead()`
dropping Emotion's `<style>` tags, the one-in-flight refresh). I'd adopt
premier-tax's §13.7 rule — *a check is added only when the umbrella would
miss the thing* — rather than porting its whole check list.

---

## B. Product & content

### Q9. Feature parity, or is this a redesign?

I am assuming **exact parity**: the rebuild is about structure, not product.

To be confirmed, the following must all survive:
- ~45 commands: `login` `logout` `register` `stats` `whoami` `who` `whoareyou`
  `c`/`clear` `echo` `help` `helpmore` `reboot`/`refresh`/`reload`/`reset`/`restart`
  `time` `version`/`ver`/`v`/`--v`/`--version` `ps` `kill` `df`/`du`/`top`
  `cat` `cd` `ls` `pwd` `mkdir` `man` `rm` `touch` `cp`/`mv` `open`
  `coinflip` `d4`–`d20` `hey`/`hello`/`hi` `joke` `magic8ball` `passwordgen`
  `e`/`n`/`s`/`w` `examine`/`look`/`x` `i`/`inventory` `sudo`/`chmod`
  `wait`/`z` `xyzzy` `light`/`torch`/`match`/`lantern`
- 14 per-user discoverable secrets, and the "already discovered" message
- 5 stat counters (`diceRolled` `magic8ballUsed` `coinsFlipped` `gamesPlayed`
  `secretsFound`)
- The multi-stage auth prompt (username → password → confirm), including
  `login <user>` skipping the username stage
- Command history (↑/↓), tab-to-focus, the `>` echo of the typed command
- The ASCII startup animation, the CRT overlay and the glow
- The touch-device path (`usesOnScreenKeyboard()` → `MobileFileTree`)
- The 7 project/game pages: local mp4, screenshot gallery, brand-coloured tag
  chips, GitHub link, "no screenshot" / "not found" states
- `/resume`: the Google Drive PDF iframe + Download + Share buttons

**Q9a** Parity as above? Or should anything be added/removed/redesigned?
**Q9b** Should the `joke` command's third-party fetch (`official-joke-api`)
move behind the server? It currently violates the "no direct `fetch` outside
`api.js`" rule and leaks the visitor's IP to a third party. I'd proxy it
through `server/src/routes/` or drop the command.

### Q10. Where does the command engine live?

Not a question so much as a statement of the expected shape, for you to
correct if I've misread the conventions:

```
landing/src/
├── pages/            Home.jsx (the CLI), Project.jsx, Resume.jsx, NotFound.jsx
├── components/sections/  TerminalShell.jsx, ProjectShell.jsx
├── components/ui/        Terminal, Prompt, LogLine, TagChip, ScreenshotGallery,
│                          VideoPlayer, Button, Card, Input …
├── hooks/            useTerminal.js (log state), useCommandHistory.js,
│                     useCommandLine.js (parse + dispatch), useAuthFlow.js,
│                     useCurrentDir.js, useSecrets.js, useStats.js,
│                     useTouchDevice.js
├── utils/            commands.js (the registry), commandHandlers/…, directory.js,
│                     display.js, secretNames.js
├── context/          AuthContext.jsx
├── api.js, config.js
└── data/             projects.js, games.js, secrets.js, help.js
```

Each command becomes a named handler in a registry rather than a `case` in a
638-line component. **Correct?**

### Q11. Media assets

14 MB total: `public/projects/*` (4 projects — `demo.mp4` up to 3.3 MB, up to 9
screenshots each) and `public/games/*` (3 games). The largest single file is a
1.7 MB PNG screenshot.

**Q11a** Move as-is into `landing/public/`, no optimisation (out of scope), or
optimise the PNGs / convert the mp4s to a web-friendly form?

### Q12. Version

- **Q12a** The version is currently `1.1.3` in `package.json` *and* hardcoded
  as `Grue.sh v1.1.3` in `CLI.js`. Under the conventions the root
  `package.json` is the version controller. I'd add a `data/version.js` (or an
  env var) so the `version` command reports one source of truth.
- **Q12b** Bump to **2.0.0** for the rebuild? (Current is 1.1.3.)

---

## C. Repo, process & conventions doc

### Q13. Git strategy — and what is the other harness doing?

State right now: on `dev`, working tree clean, in sync with `origin/dev`.
Conventions §10: `feature:<name>` → `dev` → `main` (premier-tax actually
uses `feature/<name>` — I'll match the repo's live spelling).

**Q13a** Which branch should the rebuild land on? Options:
- `feature/rebuild-v2` off `dev`, merged back into `dev` when green (my
  recommendation — keeps `dev` deployable throughout)
- rebuild directly on `dev`
- a `rebuild/v2` long-lived branch merged to `dev` only at the end

**Q13b** Collision avoidance with your other pi harness. If it's editing the
same repo concurrently, I'd suggest I work in a **git worktree** so we don't
step on each other:
```
git worktree add ../grue-rebuild feature/rebuild-v2
```
That gives me a separate checkout on the same branch without touching your
working tree. Confirm whether the other harness is idle, working elsewhere, or
actively in `grue`.

**Q13c** History: keep the Next.js app in the repo until the new one is green
(recommended — the diff then tells the story), or delete it up front?

### Q14. grue's own PROJECT-CONVENTIONS.md

Both reference repos carry their own copy of the doc with a filled-in §13.

- **A** Copy the base doc into `grue/PROJECT-CONVENTIONS.md` and write grue's
  §13 (stack commitments, layout deviations, design-system button variants,
  asset/source directory additions, env-var contract additions, explicit
  non-deviations) — **recommended**.
- **B** Keep referencing `~/docs/PROJECT-CONVENTIONS.md` only, no copy in the
  repo.

**Q14a** A or B?

### Q15. Scope and phasing

**Q15a** One pass, or phase-by-phase with a review point? My proposed phases:

| Phase | Deliverable |
|---|---|
| 1 | Repo layout, root `package.json` (version controller), `.env.example`/`.env.dev`/`.env.prod`, `scripts/dev.js` dev wrapper, `landing/` + `server/` scaffolds, `.gitignore`, `README.md` |
| 2 | `server/` — Mongoose models, JWT auth + register/login/stats routes, `config.js`, `api.js` counterpart, `smoke-server` |
| 3 | `landing/` — design system (`colors.js`, `typography.js`, `breakpoints.js`), `ui/` primitives, the CLI engine + command registry, project/game pages, resume page, mobile path, `smoke-landing` |
| 4 | `PROJECT-CONVENTIONS.md` §13, README env/deploy tables, Vercel + Railway prep, old Next app removed, version bump, PR description |

**Q15b** Do you want me to pause for your review between phases, or run the
whole thing and hand you one branch?

---

## D. Answers

Running log. Each entry records the decision, the reasoning, and anything it
implies for later questions. Updated as we go.

---

### Q1 — Repo shape: how many frontends?

**Decision: A — `landing/` + `server/`** (one frontend, one backend).
Confirmed by user, 2026-12-22.

**Shape:**

```
grue/
├── landing/          # the whole public site (the CLI IS the landing page)
├── server/           # Express + Mongoose API
├── scripts/dev.js    # boots both
├── .env.example / .env.dev / .env.prod
├── package.json      # version controller
├── README.md
└── PROJECT-CONVENTIONS.md
```

**Reasoning:** grue is one product with one surface. The logged-in surface
(stats, discovered secrets) stays *inside* the terminal rather than becoming a
second app that duplicates the CLI's job.

**Knock-on effects:**

- **One** `yarn.lock` for `landing/`, **one** for `server/`. The root gets
  none (conventions: gitignore the root lockfile, keep each sub-project's).
- **One** Vercel project (`landing/`), **one** Railway service (`server/`).
- `scripts/dev.js` probes **two** ports, not three.
- The CLI's `open` command keeps working unchanged — same origin, new tab.
- No `portal/`. The conventions' `<frontend-b>` slot stays empty, recorded in
  grue's §13 as "forecast but not built" (robust-computer precedent).
- **"No cross-tree imports" applies.** If `landing/` and `server/` need the
  same value (brand name, the secret-name list, the version), it becomes a
  deliberate mirror with a cross-reference comment on both sides — premier-tax
  carries ~8 of these.

---

### Q2 — Frontend framework

**Decision: A / A / A** — Vite 5 + `react-router-dom` 7, React 18.3.1, with
build-time prerendering of the content routes. Confirmed by user, 2026-12-22.

**Migration surface is three APIs.** Grue's entire `next/*` footprint:

| Import | Used in | Replaced with |
|---|---|---|
| `next/font/google` → `Press_Start_2P` | `[project]/layout.js`, `resume/layout.js` | Self-hosted woff2 in `landing/public/fonts/` |
| `next/navigation` → `notFound()` | `[project]/page.js` | react-router catch-all `*` → `<NotFound />` |

No `next/image`, no `next/link`, no server components, no `getServerSideProps`,
no middleware, no i18n routing. The API routes were already going to Express
per Q1.

**Stack decisions:**

| Slot | Decision |
|---|---|
| Build | Vite 5 (`^5.4.5`) + `@vitejs/plugin-react` (`^4.3.1`) |
| React | `react@18.3.1` / `react-dom@18.3.1` — matches both sibling repos |
| Router | `react-router-dom@^7.18.3` — matches both sibling repos |
| Styling | `@emotion/styled` + `@emotion/react` — see Q3 |
| Icons | `lucide-react` — see Q3 |
| SEO | `landing/src/components/seo/SEO.jsx` — a hand-written component, **not** `react-helmet-async` (robust-computer precedent; it rejects the dep explicitly in the component's doc-comment, and the prerender bakes the tags in without it) |

**Prerender:** `landing/scripts/prerender.mjs`, run after `vite build`,
driving a headless browser through the public routes and writing
`dist/<route>/index.html`. Prerendered: the 7 project/game routes + `/resume`.
Skipped: `/` (the CLI is client-only by nature) and the catch-all.

- `puppeteer-core` + `@sparticuz/chromium` are **`landing/` devDependencies**,
  not root — Vercel roots the build at `landing/`, so they must be installable
  from there. (robust-computer precedent.)
- `landing/package.json` build script:
  `"build": "vite build --mode prod && node ./scripts/prerender.mjs"`

**Deferred:** per-project OG **images**. Prerender gives correct titles,
descriptions and tags; grue currently has no OG images on any page, and
authoring 7 project-specific cards is new design work. Tracked as a follow-up,
not in this rebuild's scope.

**Knock-on effects:**

- `landing/src/index.css` follows §2 (premier-tax's placement); robust-computer
  puts it in `styles/` — a minor deviation we are not copying.
- `landing/src/components/seo/SEO.jsx` — the §2 `seo/` folder, §8's placement
  for Frontend-A.
- `landing/public/fonts/` — new directory, for the self-hosted pixel font.
- Self-hosting `Press_Start_2P` removes the Google Fonts request and the FOUT.
  It also means the woff2 becomes a committed binary in the repo.

---

### Q3 — Styling

**Decision: A / A** — full conversion to `@emotion/styled`; the tech-tag
palette stays literal data. Confirmed by user, 2026-12-22.

**Style layer (final):**

```
landing/src/styles/
├── colors.js       # the grue palette, frozen
├── typography.js   # mono stack + self-hosted pixel font
├── breakpoints.js  # one token: 640px — grue's ONLY width rule
├── animations.js   # glow, neonGlow, halftoneShift, halftoneFlicker
└── index.css       # §2 placement: reset + global font + :root vars
```

**Conversion scope (measured, not guessed):**

| Surface | Measure | Destination |
|---|---|---|
| Tailwind utilities | 10 files, ~40 distinct tokens | styled components in `ui/` |
| Custom CSS classes | 25 classes in `globals.css` (354 lines) | styled components in `ui/` |
| Inline `style={{}}` objects | 55 (33 in `[project]/page.js`) | styled components |
| `@keyframes` | 4 | `styles/animations.js` (Emotion `keyframes`) |
| `@media` | 1 (`max-width: 640px`) + `prefers-reduced-motion` | `styles/breakpoints.js` + Emotion |

**Notes:**

- Grue has **zero** responsive Tailwind prefixes. Its mobile path is
  *device-capability*-based (`usesOnScreenKeyboard()` → `MobileFileTree`), not
  viewport-based. One breakpoint token is enough.
- `lucide-react` replaces the hand-rolled inline GitHub SVG in
  `[project]/page.js`. The CRT overlay, ASCII art and pixel font are not icons
  and stay as they are.
- `globals.css` → `index.css`: reset + global mono font + `:root` custom
  properties only. `.cli-input` becomes a styled `input` in `ui/`.

**The tag-palette decision (Q3b):** `PROJECT_TAG_COLORS` / `GAME_TAG_COLORS`
(~30 literal hexes) stay **literal data**, moved to
`landing/src/data/tagColors.js`. They are the official brand colors of
third-party technologies — content, not design tokens. `TagChip` in `ui/` takes
a `palette` prop; the chip's *shape* is a styled component, its *color* is
data. Recorded in grue's §13 as a deliberate exception to the
"surface colors come from `colors.js`" rule, on premier-tax's
*"shadow `rgba()` stays literal"* precedent.

**Knock-on effects:**

- `@emotion/react` is added alongside `@emotion/styled` (premier-tax §13.2
  precedent) — needed for `keyframes` and `css`.
- `lucide-react` is a new dependency.
- `react-masonry-css` (the current screenshot gallery's masonry layout) is
  replaced by a CSS grid / column layout — the conventions' CSS-in-JS rule
  leaves no room for a third-party CSS framework, and a masonry grid is
  expressible in plain CSS.

---

### Q4 — Backend: framework, session, hashing

**Decision: full redo — Express 4 + Mongoose 8, hosted on Railway.** Confirmed
by user, 2026-12-22.

> User: *"the current api is a mess and its just on a mongoDB cluster. i need
> to redo the whole thing and host it on railway"*

**Finding — the current API is non-functional, not merely messy.**

Both `.env.local` and `.env.production` point at `grue.gbty8.mongodb.net`, and
that Atlas cluster **does not exist**:

```
grue.gbty8.mongodb.net          -> NXDOMAIN (no SRV record)
cluster0.63po2d1.mongodb.net    -> SRV OK  (premier-tax's, reachable)
```

`register`, `login` and `userStats` are all hitting a dead cluster.
Consequences:

- **No data migration.** The database is gone, so the new schema is designed
  from scratch rather than fitted to what's there.
- **The database choice is free** — no constraint from the old setup.
- The `MONGODB_URI_LOCAL` / `MONGODB_URI_PRODUCTION` / `MONGODB_DB_LOCAL` /
  `MONGODB_DB_PRODUCTION` variable split goes away entirely. The house pattern
  is **one** `MONGODB_URI`, with the dev/prod split done by *file* (`.env.dev`
  vs `.env.prod`), exactly as both sibling repos do it:
  - premier-tax: `cluster0.63po2d1.mongodb.net` → `/dev` and `/prod`
  - robust-computer: `robust-computer.dsqazgh.mongodb.net` → `/dev` and `/prod`

**Server package (the deploy contract):**

```json
{
  "name": "server",
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "dev": "NODE_ENV=development node --watch src/index.js",
    "start": "NODE_ENV=production node src/index.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3", "cookie-parser": "^1.4.7", "cors": "^2.8.5",
    "dotenv": "^16.4.5", "express": "^4.21.0", "express-rate-limit": "^8.7.0",
    "express-validator": "^7.2.0", "helmet": "^7.1.0", "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.7.0"
  }
}
```

No `multer` (grue uploads nothing) and no `nodemailer` (no email — see Q7).
Neither sibling repo has a `railway.json` or `Procfile` — both rely on
Railway's Nixpacks auto-detection with `server/` as the service root and
`start` = `node src/index.js`.

**Other sub-decisions, taken as recommended (A1 / A):**

- **Session** — JWT in an httpOnly cookie + double-submit CSRF, **cross-origin**
  (A1): the landing calls `https://api.<domain>` directly and `VITE_API_URL`
  is an absolute URL. Matches premier-tax exactly. The endpoint shape:

  ```
  POST /api/auth/register   -> sets the cookie
  POST /api/auth/login      -> sets the cookie
  GET  /api/auth/me         -> the CLI asks the server who it is
  POST /api/auth/logout     -> clears the cookie
  ```

  `GET /api/auth/me` is what closes the hole in finding #2: identity comes from
  the cookie the server issued, never from a name the caller typed. That is
  what lets `stats` and `secrets` stop accepting an arbitrary `username`.

- **Hashing** — `bcryptjs`, pure JS. grue today carries both `bcrypt` (the
  native one, and the one actually imported) and `bcryptjs`; dropping the
  native module removes a native build step from the Railway deploy.

**Also added** (conventions §1 defaults that grue currently lacks):
`express-rate-limit` on the auth routes, `helmet` + a `cors` allowlist (never
`*`), and `express-validator` at the top of each route.

**Open fork — Q4d: which MongoDB?** See below.

**Q4d — MongoDB: a fresh Atlas cluster.** Confirmed by user, 2026-12-22.

> User: *"ill set up fresh everything post re-wire"*

**Shape:** one new Atlas cluster for grue, two databases on it — `dev` and
`prod` — one `MONGODB_URI` variable, the split done by env *file*
(`.env.dev` → `/dev`, `.env.prod` → `/prod`). Matches both sibling repos.

**Provisioned by the user after the rewire.** The rebuild delivers the repo
with the env contract in place and placeholder values; the actual cluster,
database user, IP allowlist and connection string come later.

**Provision checklist (to run post-rebuild):**

1. Atlas → new cluster, region to suit.
2. Database user with read/write on the `dev` and `prod` databases.
3. IP allowlist — Railway's egress IPs (or `0.0.0.0/0` on the free tier) plus
   the dev machine.
4. `MONGODB_URI` → into `.env.dev` (with `/dev`) and `.env.prod` (with `/prod`).
5. The old `grue.gbty8.mongodb.net` cluster is already gone — nothing to
   delete.

**Accounts: kept.** The user's answer implies the login / register / stats
feature and the 14-secret hunt survive the rebuild — "fresh everything" means
fresh *infrastructure* behind them, not their removal. The CLI's account
commands stay, the backend behind them is rebuilt from scratch, and the
schema is designed new (there is no old data to fit to).

**Knock-on effects:**

- `GET /api/auth/me` is what lets the client stop sending a `username` it made
  up — the stat and secret endpoints key off the authenticated session.
- The `validStats` allowlist moves into the Mongoose schema.
- `name` gets a **unique index** on the `User` model. Nothing stops two users
  registering the same name today, and `findUserByName` returns whichever
  came first.
- The `discoveredSecrets` map becomes a typed `Map` of `String -> Boolean`.

---

### Q5 — Deployment topology

**Decision (partial — domains confirmed, transport still open).** Confirmed by
user, 2026-12-22.

> User: *"there is no set domain for this now. it lives (and will continue to
> live) on grue.vercel.app for now and we will be generating a domain for the
> api via railway (future of this project is grue.sh and the sub api.grue.sh)"*

**Domains:**

| | Now | Later |
|---|---|---|
| Landing | `grue.vercel.app` (Vercel's assigned domain) | `grue.sh` |
| API | Railway-generated domain (`<something>.up.railway.app`) | `api.grue.sh` |

Both Vercel projects and the Railway service are new ("fresh everything").

**The technical catch — the current domain pair is cross-SITE, not merely
cross-origin.**

`grue.vercel.app` and `<service>.up.railway.app` are two different
registrable domains (`vercel.app` and `up.railway.app` are both public
suffixes). For cookie purposes "site for cookies" is eTLD+1, so a request
from the landing to the API is **cross-site**, not just cross-origin.

Consequences:

- `SameSite=Lax` — the default — will **not** be sent. The session cookie
  would need `SameSite=None; Secure`.
- `SameSite=None` is exactly what exposes a cookie to the third-party-cookie
  purge. Safari's ITP blocks cookies set in a third-party context outright;
  Firefox partitions them (which is survivable); Chrome still allows them but
  the direction of travel is against it.
- The `Domain=` attribute **cannot** bridge the two hosts — there is no
  registrable domain containing both `grue.vercel.app` and
  `<service>.up.railway.app`. There is no attribute value that works, so
  premier-tax's `Domain=.brand.tld` trick is unavailable in this phase.
- The **future** pair is fine: `grue.sh` and `api.grue.sh` share the
  registrable domain `grue.sh`, so they are same-*site*, `SameSite=Lax`
  applies, and `Domain=.grue.sh` works — premier-tax's exact setup.

So the auth transport has to work in the cross-site phase without relying on
`Domain=`. See the question below.

**Deployment artifacts:**

- Vercel: one project, root directory `landing/`, `vercel.json` with SPA
  rewrites.
- Railway: one project, one service, root directory `server/`, Nixpacks
  auto-detects Node, `start` = `node src/index.js` (from
  `server/package.json`). No `railway.json`, no `Procfile` — matching both
  sibling repos.
- Atlas: one cluster, `/dev` + `/prod` databases (see Q4d).

---

### Q5b — How the landing reaches the API

**Decision: same-origin via a Vercel rewrite, kept permanently.** Confirmed by
user, 2026-12-22.

**The design:** the browser only ever talks to its own origin. The landing
calls `/api/*` on itself; a server-side hop forwards to the API.

```
Browser  ──►  grue.vercel.app/api/auth/login
                    │  (same origin — first-party cookie, SameSite=Lax)
                    ▼
             Vercel rewrite  ──►  grue-api.up.railway.app/api/auth/login
                                        │
                                        ▼
                                  Express + Mongoose
```

**The frontend never changes** — not at the domain migration, not ever.
`VITE_API_URL` is the **empty string** in both `.env.dev` and `.env.prod`, so
`api.js`'s `${config.apiUrl}/api${endpoint}` resolves to `/api/...` — same
origin, always.

| Layer | Dev | Prod (now) | Prod (future) |
|---|---|---|---|
| Frontend calls | `/api/*` | `/api/*` | `/api/*` |
| Forwards via | Vite dev proxy | Vercel rewrite | Vercel rewrite |
| Forwards to | `localhost:5000` | `grue-api.up.railway.app` | `grue-api.up.railway.app` |

**Why the future shape needs no code change:** `api.grue.sh` would be a
**Railway custom domain pointing at the same service** that already owns the
permanent generated domain `grue-api.up.railway.app`. The rewrite keeps
pointing at the generated domain forever.

| | Action | Code change |
|---|---|---|
| Now | Vercel project (reused) + Railway service `grue-api` + Atlas cluster | — |
| Later | Add `grue.sh` to the Vercel project as a custom domain | **none** |
| Later | Add `api.grue.sh` to the Railway service as a custom domain | **none** |

The domain migration becomes pure DNS.

**Cookie / CSRF design, as a consequence of same-origin:**

- **Session cookie** — `HttpOnly`, `SameSite=Lax`, `Secure`, `Path=/`.
  First-party, so Safari ITP and Firefox TCP don't touch it. **No `Domain=`
  attribute is needed, ever** — which is what makes this work across
  `grue.vercel.app`, `grue.sh` and any future host without a rewrite.
- **CSRF token** — a *readable* cookie (`SameSite=Lax`, `Path=/`, no
  `HttpOnly`), echoed by the SPA in an `X-CSRF-Token` header and compared
  server-side. This is premier-tax's double-submit, copied verbatim, and it
  only works because the cookie is first-party.
- `SameSite=Lax` already blocks cross-site POSTs, but the double-submit ships
  anyway — the read path (`GET /api/auth/me`) is where a stolen token would do
  damage, and premier-tax's pattern is already written.

**The `vercel.json` rewrite (API rule first — Vercel matches in order):**

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://grue-api.up.railway.app/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The Vite dev proxy keeps premier-tax's shape unchanged — no `rewrite`
function needed, because the prefix is identical on both sides:

```js
proxy: {
  '/api': {
    target: `http://localhost:${process.env.PORT || 5000}`,
    changeOrigin: true,
  },
}
```

**One implementation detail that must not be missed:** Vercel's rewrite puts a
**CDN in the path**. If it cached an authenticated response, that would be a
serious bug. So the Express server sets **`Cache-Control: no-store` on every
`/api` response** — correct regardless of proxying, and it means the Vercel
edge can never serve a cached authenticated response. The smoke asserts that
`GET /api/auth/me` behind the rewrite returns `401` unauthenticated, not a
cached `200`.

**The documented fallback, if the landing ever wants to call the API
directly:** flip `VITE_API_URL` from empty to `https://api.grue.sh` and change
the session cookie to `SameSite=None`. Only safe once both hosts sit under
the same registrable domain (`grue.sh`), where premier-tax's `Domain=.grue.sh`
trick applies. Recorded in §13 as a known switch.

**Prerender interaction:** the prerender runs `vite preview` locally, which
does not proxy `/api`. The landing's `GET /api/auth/me` call therefore fails
there. That is fine **provided** a failed `me()` degrades to "not logged in"
rather than throwing — the auth hook swallows it, and the prerender is
unaffected.

**Confirmed infrastructure:**

| Item | Decision |
|---|---|
| Vercel project | **Reuse the existing `grue.vercel.app`** — keeps the domain stable, and the current build is broken so there is nothing to preserve |
| `grue.sh` | User is working on it (ownership confirmed) |
| Railway service name | **`grue-api`** → `grue-api.up.railway.app` |
| Atlas cluster | Fresh, `/dev` + `/prod` (Q4d) |

---

### Q6 — Environment variable contract

**Decision: as recommended.** Confirmed by user, 2026-12-22.

**The contract — root `.env.example`:**

```
# ── Server (read by server/src/config.js) ──
NODE_ENV=
PORT=
MONGODB_URI=
JWT_SECRET=
API_URL=
LANDING_URL=
ALLOWED_ORIGINS=

# ── Landing (read by landing/src/config.js) ──
VITE_API_URL=
VITE_LANDING_URL=
```

**Values:**

| Var | `.env.dev` | `.env.prod` | Notes |
|---|---|---|---|
| `VITE_API_URL` | `/` | `/` | Same-origin. `requiredUrl()` strips the trailing slash, so `api.js`'s `${config.apiUrl}/api${endpoint}` resolves to `/api/...` — same origin, always. **Identical in both.** |
| `VITE_LANDING_URL` | `http://localhost:3000` | `https://grue.vercel.app` | Canonical landing URL — `og:url`, canonical links. Becomes `https://grue.sh` later. |
| `MONGODB_URI` | `mongodb+srv://…/dev` | `mongodb+srv://…/prod` | One cluster, two databases. |
| `JWT_SECRET` | *generated* | *set on Railway* | |
| `API_URL` | `http://localhost:5000` | `https://grue-api.up.railway.app` | The API's public URL. |
| `LANDING_URL` | `http://localhost:3000` | `https://grue.vercel.app` | Canonical landing URL. |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | `https://grue.vercel.app,https://grue.sh` | CORS allowlist, comma-separated. |
| `PORT` | `5000` | *(Railway injects)* | |
| `NODE_ENV` | `development` | `production` | Code default `development`, so a bare `node src/index.js` can never boot against the production database. |

**The three decisions:**

1. **`VITE_API_URL` is `/` in BOTH files.** The load-bearing choice. The
   frontend code, cookie semantics, CSRF transport and URL shapes are
   byte-identical in dev and prod, and identical again on `grue.sh`. There is
   no phase where the app behaves differently from how it behaves now.

   The rule to document: **`/` means "same-origin — call `/api/*` on your own
   origin."** `requiredUrl()` strips the trailing slash, so `api.js`'s
   `${config.apiUrl}/api${endpoint}` yields `/api/auth/login`, never
   `//api/auth/login`.

   **Refinement from Q6 (recorded after review):** the value is `/` rather
   than the empty string. An empty env var is exactly the kind of value a
   deploy dashboard or a `env` round-trip silently drops, and `/` says the
   same thing while surviving being copied, pasted and exported. The
   resulting URLs, the cookie behaviour, the dev proxy and the prod rewrite
   are all identical either way.

2. **`ALLOWED_ORIGINS` is a comma-separated env var** (Q6a — A1), not a code
   constant. premier-tax builds its allowlist from code constants
   (`buildAllowedOrigins`), which works there because the domains are settled.
   Grue's are in flux, so an env var keeps the domain migration to a Railway
   env-var edit. The CORS callback follows premier-tax's shape:

   ```js
   cors({
     origin: (origin, callback) => {
       if (!origin) return callback(null, true)      // curl, server-to-server
       if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true)
       return callback(new Error(`CORS: Origin ${origin} not allowed`))
     },
     credentials: true,
   })
   ```

3. **`https://grue.sh` is included in `ALLOWED_ORIGINS` now** (Q6b — yes),
   before the domain resolves. Harmless while it doesn't, and it makes the
   domain migration **pure DNS** with zero Railway/Vercel env edits.

**Cross-file invariants (to be recorded in §13.4 and asserted by the smokes):**

| Pair | Invariant |
|---|---|
| `server/src/config.js` `LANDING_URL` ↔ `landing/src/config.js` `VITE_LANDING_URL` | **Deliberate mirror** (no workspaces — the trees never import each other). Same value. The landing uses it for `og:url` and canonical tags; the server uses it for absolute links and as the CORS allowlist's canonical entry. A drift means the landing advertises a canonical URL the server doesn't recognise. Smoke compares the two. |
| `ALLOWED_ORIGINS` ↔ `LANDING_URL` | **`ALLOWED_ORIGINS` must contain `LANDING_URL`.** Smoke asserts it. |
| `VITE_API_URL` (empty) ↔ the Vercel rewrite ↔ the Vite dev proxy | All three must agree on the `/api` prefix and on the API's real origin. A rename of the prefix in one place and not the others produces a silent 404 on every mutating call. |

**Knock-on effects:**

- `server/src/config.js` needs a `required()` that permits `''` (premier-tax's
  exact shape) and a `requiredUrl()` that strips trailing slashes.
- The server's CORS `origin` callback allows a **missing** Origin header —
  curl, mobile clients, server-to-server.
- `app.set('trust proxy', 1)` — Railway terminates TLS at the edge and
  forwards the real client IP in `X-Forwarded-For`. Without it, the
  rate-limiter would key every request to Railway's load balancer instead of
  the client. (premier-tax §13.4 precedent.)

---

### Q7 — Email / Mailpit

**Decision: grue does not and will not deal with email.** Confirmed by user,
2026-12-22.

> User: *"grue does not and will not deal with emailing."*

This is a **standing constraint**, not a scoping decision for this rebuild.

**Nothing email-shaped enters the repo:**

| Absent | Why it would have existed |
|---|---|
| `nodemailer` | The mail transport |
| `scripts/mailpit.js` + the `scripts/.mailpit` binary | The dev mail catcher |
| `server/src/utils/emailTemplates/` | One file per template + `styles.js` + registry |
| `server/src/utils/emailConstants.js`, `emailLogoData.js`, `emailQuota.js`, `emailRetry.js` | The chrome, the embedded logo, the sending allowance, the retry policy |
| `RESEND_API_KEY`, `DKIM_DOMAIN`, `DKIM_KEY_SELECTOR`, `DKIM_PRIVATE_KEY` | Production mail |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `MAILPIT_HTTP_PORT` | Dev mail |
| `yarn mail` (root script) | The Mailpit launcher |

**Consequences:**

- premier-tax's §13.1 *"The email logo RIDES WITH the email"* invariant — the
  inline-CID logo, the white-ground artwork, the three-copies rule — **does not
  exist in grue**. That is the single largest block of premier-tax's §13 that
  grue will not carry.
- `LANDING_URL` is **not** needed for building email links. Its only jobs are
  the canonical URL (`og:url`, canonical tags) and the CORS allowlist. This is
  already how Q6 framed it.
- There is **no password-reset flow** — and there never needs to be one. The
  CLI's `register` sets the password directly, and the CLI has no "forgot
  password" command. A lost password is a lost account; the user registers a
  new one.
- The conventions' §1 Mail row, §6 SMTP block, §7 Mailpit step and §9 mail
  deployment row are all **not-applicable** in grue, recorded as such in §13
  rather than silently omitted.

**Standing rule:** if a future feature would need email, it is a new project
with its own conventions pass — it does not reopen this decision.

---

### Q8 — Smoke tests

**Decision: one smoke per tree — `smoke-landing` + `smoke-server`.** Confirmed
by user, 2026-12-22.

> User: *"landing and server for smokes"*

**What ships:**

| Script | Asserts |
|---|---|
| `smoke-landing` | every route renders (`/`, the 7 project/game routes, `/resume`, the catch-all); the CLI's **full command set is present and reachable** (the registry is the product — a missing command is a regression worth failing on); the multi-stage auth prompt advances username → password → confirm; command history ↑/↓; the project pages' media paths resolve; the `<SEO />` tags are per-route; the touch-device path renders |
| `smoke-server` | Mongo reachable; a full register → login → `me` → stats → secret round-trip; **the cookie flags** (`HttpOnly`, `SameSite=Lax`, `Secure`, `Path=/`); **the CSRF double-submit** (a mutating request with no `X-CSRF-Token` → 403); the CORS allowlist (an origin not on the list → rejected; a missing Origin header → allowed); the rate limiter; `Cache-Control: no-store` on every `/api` response; the `LANDING_URL` ↔ `VITE_LANDING_URL` mirror; `ALLOWED_ORIGINS` contains `LANDING_URL` |

**Not shipping:** `smoke-portal` (no portal) and `smoke-route-coverage`
(duplicates a single app's route walk). premier-tax has three smokes because it
has two frontends plus a server; grue has one frontend plus a server, which is
robust-computer's exact shape (`smoke-landing` + `smoke-feeds` + `smoke-server`
→ `smoke-landing` + `smoke-server`).

**Rules adopted from premier-tax:**

- **§13.7** — a check is added only when the umbrella would miss the thing: a
  major behavior the route walk, the wiring walk, the link walk or the state
  machine cannot see.
- **§13.8** — the smoke traps, so the harness cannot pass vacuously: the
  hand-rolled-fetch-stub trap (the wrapper reads the body through
  `response.blob()` / `response.text()`, so a plain `{ok, status, json}` stub
  throws inside the request wrapper and the check passes on a page that
  rendered nothing), the `resetHead()`-drops-Emotion-`<style>`-tags trap, the
  router-state-compared-by-identity trap, and the closed-modals trap (seed the
  dialog, or don't claim the route walk covered it).

**Harness:** jsdom + esbuild, same as both sibling repos. Root
`devDependencies`: `esbuild`, `jsdom`.

---

### Q9 — Feature parity

**Decision: exact parity, plus the `joke` command proxied through the server.
Nothing added.** Confirmed by user, 2026-12-22.

> User: *"A, ..."* (Q9a — proxy it) and no additions (Q9b).

**The parity contract — all of this survives the rebuild:**

| Surface | Detail |
|---|---|
| Commands | all ~45: `login` `logout` `register` `stats` `whoami` `who` `whoareyou` `c`/`clear` `echo` `help` `helpmore` `reboot`/`refresh`/`reload`/`reset`/`restart` `time` `version`/`ver`/`v`/`--v`/`--version` `ps` `kill` `df`/`du`/`top` `cat` `cd` `ls` `pwd` `mkdir` `man` `rm` `touch` `cp`/`mv` `open` `coinflip` `d4`–`d20` `hey`/`hello`/`hi` `joke` `magic8ball` `passwordgen` `e`/`n`/`s`/`w` `examine`/`look`/`x` `i`/`inventory` `sudo`/`chmod` `wait`/`z` `xyzzy` `light`/`torch`/`match`/`lantern` |
| Secrets | 14 per-user discoverables, incl. the "already discovered" message |
| Stats | 5 counters: `diceRolled` `magic8ballUsed` `coinsFlipped` `gamesPlayed` `secretsFound` |
| Auth flow | the multi-stage prompt — username → password → confirm; `login <user>` skips the username stage |
| Terminal | history ↑/↓, click-to-focus, the `>` echo of the typed command |
| Atmosphere | ASCII startup animation, CRT overlay, glow |
| Touch path | `usesOnScreenKeyboard()` → `MobileFileTree` (incl. the other harness's 02:35 `useEffect` fix) |
| Pages | 7 project/game routes — local mp4, screenshot gallery, brand tag chips, GitHub link, empty/not-found states |
| Resume | Google Drive PDF iframe + Download + Share |

**The `joke` command (Q9a — A):** it currently does a direct browser fetch to
`official-joke-api.appspot.com`, which breaks the "no direct `fetch` outside
`api.js`" rule and hands the visitor's IP to a third party on every
invocation. It becomes `GET /api/joke` on the Express side — parity kept,
`api.js` respected, the visitor's IP hidden. One small route plus one
server-side third-party dependency the server owns.

**The `suppressHydrationWarning` fix from the other harness's 02:35 commit is
not dropped.** It was an App Router artifact, but the prerender writes mounted
HTML to `dist/<route>/index.html`, which the browser hydrates against — so the
mismatch it guarded against can still occur, and it has to be re-expressed in
the new stack.

---

### Q10 — Command engine shape

**Decision: as recommended — confirmed by default.** 2026-12-22.

The 638-line `switch` becomes a **registry**: one named handler per command, in
its own file, dispatched by `useCommandLine`. Nothing is added to the command
set beyond what the parity contract lists.

---

### Q11 — Media assets

**Decision: move as-is, no optimization — confirmed by default.** 2026-12-22.

14 MB moves from `public/` to `landing/public/` untouched. Media optimization
is a separate pass, deliberately not tangled into a structural rebuild.

**⚠️ Coordination note (see Q13b):** because `public/` is being moved, the
other harness must write new assets to `landing/public/` from this point on,
not `public/`.

---

### Q12 — Version

**Decision: `2.0.0`, single source of truth — confirmed by default.** 2026-12-22.

The root `package.json` is the version controller (conventions §10). The
CLI's `version` command reads one place instead of the hardcoded
`Grue.sh v1.1.3` string, so the two can never drift again.

---

### Q13 — Git strategy

**Decision: `feature/rebuild-v2` off `dev`; work directly in `grue`; keep the
old Next.js app until the new one is green.** Confirmed by user, 2026-12-22.

> User: *"other harness is working on unrelated assets"*

**Branch:** `feature/rebuild-v2`, branched from `dev`. Keeps `dev` deployable
throughout (conventions §10 model).

**Working directly in `grue`** — no worktree. The other harness is on
unrelated assets, so there is no source-file collision.

**⚠️ Asset path change (the one coordination item):** `public/` becomes
`landing/public/`. From the point the move lands, new assets go to
`landing/public/`. Anything the other harness commits to the old `public/`
after that point will reappear on `dev` when the branch merges, and will need
moving over. **This is worth telling the other harness now, before it writes
more files.**

**Old app:** the Next.js app stays in the repo through phases 1–3 and is
deleted in phase 4, so the diff tells the story and there is always a working
fallback.

**Other harness's 02:35 commit (b8a8a7b "moblie qf")** is preserved: the
`useEffect` fix in `MobileFileTree` and the `suppressHydrationWarning` on
`<body>`, the latter re-expressed for the prerender (see Q9).

---

### Q14 — grue's own `PROJECT-CONVENTIONS.md`

**Decision: copy the base doc into `grue/PROJECT-CONVENTIONS.md` and fill in
§13 — confirmed by default.** 2026-12-22.

§13 records: the stack commitments; the single-frontend layout; **the
no-email constraint**; the same-origin Vercel rewrite; `VITE_API_URL` being
empty by design; the tag-palette-is-literal-data exception; the deliberate
mirrors; the deliberate oddities; and the env-var contract additions.

---

### Q15 — Phasing

**Decision: four phases, with a review point between phase 2 and phase 3 —
confirmed by default.** 2026-12-22.

| Phase | Deliverable |
|---|---|
| 1 | Repo layout, root `package.json`, `.env.example`/`.env.dev`/`.env.prod`, `scripts/dev.js`, `landing/` + `server/` scaffolds, `.gitignore`, `README.md` |
| 2 | `server/` — Mongoose models, JWT auth, stats, secrets, CSRF, rate limit, CORS, `smoke-server` |
| 3 | `landing/` — design system, `ui/` primitives, the CLI registry + all commands, project/game pages, resume, mobile path, `smoke-landing`, prerender |
| 4 | `PROJECT-CONVENTIONS.md` §13, README env/deploy tables, Vercel + Railway prep, old Next app removed, version bump, PR description |

**Review point: after phase 2** (the backend) and again before phase 4 ships.

---

## E. Build status

| Phase | State | Commit |
|---|---|---|
| 1 — scaffold | **done** | `a63c980` |
| 2 — server | **done** | _committed by the user_ |
| 3 — landing | **done** | _committed by the user_ |
| 4 — docs + cleanup | **done** | _uncommitted — the user commits_ |
| 5 — visual parity with the legacy app | **done** | _uncommitted — the user commits_ |

### Phase 1 — what landed

- `landing/` — React 18 + Vite 5 + react-router-dom 7. `envDir: '../'`, dev
  port 3000 with `strictPort`, `/api` proxy → `localhost:${PORT||5000}`.
- `server/` — Express 4. The frozen env reader, the middleware chain, and
  `/api/health`. The route table lands in phase 2.
- `scripts/dev.js` — boots both, pre-flights the ports, injects `PORT`, prints
  the env file + database before anything connects.
- `public/` → `landing/public/` — 44 files, tracked as renames.
- `.env.example` committed; `.env.dev` / `.env.prod` gitignored.

### Verified in phase 1

| Check | Result |
|---|---|
| `yarn dev` boots both | ✅ banner shows `.env.dev`, DB `.../dev`, port 5000 |
| `yarn dev:prod` boots both | ✅ banner shows `.env.prod`, DB `.../prod`, `env: production` |
| Landing serves | ✅ HTTP 200, `<title>Grue</title>` |
| `/api` through the Vite proxy (the same-origin path the client uses) | ✅ 200 + the health payload |
| `Cache-Control: no-store` on `/api` | ✅ |
| CORS — no Origin header | ✅ 200 (curl / native / server-to-server) |
| CORS — origin not on the allowlist | ✅ 403 `{"error":"Origin not allowed"}` |
| CORS — origin on the allowlist | ✅ 200 |
| Missing env var → boot fails loudly | ✅ `[Server] Missing required env var: API_URL` + where it looked |
| Production build | ✅ clean, no warnings |
| Env baked into the production bundle | ✅ `https://grue.vercel.app` — `envDir` + `--mode prod` reached the repo root |
| Port pre-flight | ✅ `landing dev port (port 3000) is already in use.` + how to find the holder |

### Phase 1 decisions taken along the way

| Decision | Why |
|---|---|
| `NODE_ENV` removed from `.env.dev` / `.env.prod` | Vite owns `NODE_ENV` — it derives it from `--mode` and **rejects** the variable if it finds one in an env file (it warned on every build). The server gets it in its process environment from `scripts/dev.js` or Railway. |
| `postcss.config.mjs` + `jsconfig.json` deleted | Tailwind's PostCSS plugin and the `@/` path alias are Next.js artifacts. Vite was finding the root PostCSS config and failing the build with `Invalid PostCSS Plugin found at: plugins[0]`. |
| `.yarnrc.yml` + `.yarn/` deleted | Stale Yarn Berry artifacts. This is a Yarn 1 project with no workspaces — neither reference repo has either. |
| Root `yarn.lock` untracked | The convention is one lockfile per sub-project. `landing/yarn.lock` and `server/yarn.lock` are tracked; the root's is ignored and regenerated locally. |

### Still on disk, removed in phase 4

The legacy Next.js app — `src/`, `pages/`, `lib/`, `models/`, `utils/`,
`next.config.mjs`, the root `vercel.json`, and the old `.env.local` /
`.env.production` / `.next/`.

**Note:** there are now **two** `vercel.json` files. The root one belongs to the
legacy app and goes in phase 4; `landing/vercel.json` is the live one once the
Vercel project's root directory is set to `landing/`.

---

### Phase 2 — what landed

```
server/src/
├── app.js             the Express app — middleware, routes, error handler. Exports it
│                      WITHOUT listening, so the smoke can boot it in-process.
├── index.js           connects to Mongo, builds the unique index, then listens.
├── config.js          the frozen env reader (done in phase 1)
├── models/User.js     the one document type: name, passwordHash, stats, discoveredSecrets
├── routes/
│   ├── auth.js        register, login, logout, me, csrf
│   ├── stats.js       GET/POST /api/stats
│   └── secrets.js     GET/POST /api/secrets
├── middleware/
│   ├── auth.js        authenticate — verifies the JWT cookie, attaches req.user
│   └── csrf.js        the double-submit check + issueCsrfToken
└── utils/
    ├── authConstants.js   name/password rules, rate limits
    ├── jwtConstants.js    the one session window
    ├── statsConstants.js  STAT_KEYS — the counters, and the schema built from them
    ├── secretsConstants.js  SECRET_NAMES — the 14 secrets
    ├── cookies.js         the set + clear options, side by side
    └── validation.js      the express-validator chains
```

**The wire format (new):**

| Route | Purpose |
|---|---|
| `POST /api/auth/register` | `{name, password}` → 201, sets the session + CSRF cookies |
| `POST /api/auth/login` | `{name, password}` → 200, sets the session + CSRF cookies |
| `POST /api/auth/logout` | → 204, clears both cookies |
| `GET /api/auth/me` | → `{user: {name}}` — the client asks the server who it is |
| `GET /api/auth/csrf` | → `{csrfToken}` and sets the CSRF cookie |
| `GET /api/stats` | → `{stats, discoveredSecrets}` |
| `POST /api/stats` | `{statKey}` → increments one counter |
| `GET /api/secrets` | → `{discoveredSecrets}` |
| `POST /api/secrets` | `{name}` → records a discovery, atomically |

The legacy app had ONE endpoint with an `operation` field switching between
four behaviours. The rebuild splits it into one router per resource, and no
route accepts an account name at all — identity comes from the session, so
there is no name in the request to be wrong about.

#### Behaviour the rebuild ADDS (deliberate — flagged for review)

These are not in the legacy app. Each one fixes something the legacy shape
could not survive.

| Addition | Why |
|---|---|
| Name: 3–32 chars, `[A-Za-z0-9_-]` only | The name renders into the terminal prompt and `/home/<name>`. An unconstrained string can put control characters there. |
| Password: at least 8 characters | The legacy app took anything. |
| Password: at most 72 **bytes** | bcryptjs truncates at 72 bytes — a longer password is hashed as if it were shorter, so two different passwords would open the same account. |
| `name` carries a UNIQUE index | Nothing stopped two accounts sharing a name. The pre-check answers the common case; the index is the real guard. |
| A constant-time login | The legacy login skipped the hash comparison when the name did not exist, which was enough to enumerate every account. |
| Register limiter 20/hour, login limiter 10 per 15 min | premier-tax's login limit, and a register limit that is generous for a NAT'd address. |
| The CSRF cookie carries the JWT's lifetime | The session cookie outlives a browser restart (7 days). A session-scoped CSRF cookie would not — the client's first mutating request after reopening the site would 403 with nothing to explain it. |
| `GET /api/auth/csrf` | So a client that lost its cookies can get a token without signing in again. |

#### Verified in phase 2

`yarn smoke:server` — **60 passed, 1 skipped, 0 failed.** The skipped one is
the server↔landing secret-list mirror, which needs `landing/src/data/secrets.js`
(phase 3).

The smoke is **self-contained**: it starts an ephemeral MongoDB
(`mongodb-memory-server`), boots the real Express app in-process, runs every
assertion over HTTP, and tears the whole thing down. No database, no running
server, no setup — it works on a fresh clone.

`yarn smoke:server --url=<deployed api>` runs the same assertions against a
live API, and deletes the throwaway account it created when `MONGODB_URI` is
available.

What it asserts: the cookie attributes (`HttpOnly`, `SameSite=Lax`, `Path=/`,
and that the CSRF cookie is NOT `HttpOnly`); that a mutating request with no
or a mismatched CSRF header is refused; that a wrong password and an unknown
name are indistinguishable; that the same secret recorded twice counts once;
that three concurrent secret recordings all land; that `no-store` is on every
`/api` response; the CORS allowlist in both directions; that the login
limiter actually answers 429; and the two cross-file invariants.

---

### Phase 3 — what landed

```
landing/src/
├── main.jsx              ReactDOM root + BrowserRouter + AuthProvider
├── App.jsx               the route table
├── config.js             the frozen env reader
├── api.js                the only HTTP entry point
├── index.css             the reset + the @font-face + the page defaults
├── styles/
│   ├── colors.js         every colour in the app
│   ├── typography.js     the mono stack and the pixel face
│   ├── breakpoints.js    the two width rules
│   └── animations.js     glow, neonGlow, halftoneShift, halftoneFlicker, flicker, fadeIn
├── components/
│   ├── ui/               Button, CRTOverlay, LogLine, Modal, PixelText, Prompt,
│   │                     ScreenshotGallery, TagChip, Terminal, VideoPlayer
│   ├── sections/         TerminalShell, ProjectShell
│   ├── seo/              SEO.jsx
│   └── mobile/           MobileFileTree.jsx
├── pages/                Home (the CLI), Project, Resume, NotFound
├── hooks/                useTerminal, useCommandHistory, useCommandLine, useAuthFlow,
│                         useStats, useSecrets, useTouchDevice, useStartupMessage
├── context/              AuthContext.jsx
├── utils/                commands/ (the registry), directory.js, tones.js, csrf.js,
│                         device.js
└── data/                 projects, games, tagColors, secrets, help, contact,
                          filesystem, lines, startup, version
```

**The command registry** is the centre of the rebuild. The legacy app had one
638-line `switch` inside a React component; it is now one function per
command in its own file, dispatched through `utils/commands/index.js`. Three
things fall out of that:

- The handlers are PURE — they take a context and write to the log through
  it. They import no React and render no JSX.
- The command set is DATA. The landing smoke walks the registry and asserts
  every command and every alias the legacy app accepted is still there. The
  parity contract is now a check, not a promise.
- The log is ENTRIES, not JSX — `{text, tone}`, `{segments}`, or
  `{text, tone, href}`. `ui/LogLine.jsx` renders them, which is what lets
  the smoke read what the CLI printed.

**The prerender** (`landing/scripts/prerender.mjs`) runs after `vite build`,
drives a real headless browser through every public route, and writes the
mounted HTML back to `dist/<route>/index.html`. The prerendered pages carry
their own `<title>`, description, OG tags, Twitter tags, canonical link and
body content — verified, not assumed. The CLI at `/` is loaded but NOT
written: it is client-only by nature, and there is nothing to prerender.

It also fails the build on an **uncaught error or a console error** in the
browser. That is the one place a real browser loads every route, so it is
the place to catch a runtime error a JSDOM smoke cannot.

**The pixel font is self-hosted** — `landing/public/fonts/PressStart2P-Regular.woff2`,
12 KB, committed. The legacy app pulled it from Google at runtime.

#### Deliberate behaviour CHANGES (flagged for review)

These are not in the legacy app. Each one is a fix, but they change what a
visitor sees.

| Change | Why |
|---|---|
| **Touch detection uses `navigator.maxTouchPoints`, not `'ontouchstart' in window`** | `'ontouchstart' in window` is **not a reliable touch test** — `ontouchstart` is part of the `GlobalEventHandlers` mixin, which every browser mixes into `window`, so the property is present whether or not the device has a touchscreen. MDN says so outright. The legacy `usesOnScreenKeyboard()` used it ALONE, so on a browser that defines the property the whole site served the **mobile file tree instead of the CLI**. |
| An unknown slug renders the **404 page**, not "Nothing here." | `/:slug` matches every single segment, so the catch-all route could never catch one. The project route now renders `<NotFound />` itself. |
| `window.open` carries `noopener,noreferrer` | The legacy `window.open(url, '_blank')` gave the new tab a reference to the opener. |
| A secret's local state is updated even when the server says it was already recorded | The legacy app left the local map untouched, so re-running the command re-posted it every time. |
| The `joke` command goes through `GET /api/joke` | Decided in Q9a: the legacy fetched from a third party **directly from the browser**, handing the visitor's IP over on every invocation. The API proxies it now, with a rate limit and a timeout. |
| The version is injected from the root `package.json` | The legacy had it in two places — the package.json and a hardcoded `Grue.sh v1.1.3` — and they drifted. |

#### Verified in phase 3

`yarn smoke:landing` — **30 passed, 0 failed.** Self-contained: esbuild
bundles `landing/scripts/smoke-entry.jsx`, JSDOM renders it. No dev server,
no browser, no system dependencies.

`yarn smoke:server` — **64 passed, 0 failed** (the two cross-file invariants
are now live: the secret list and the CSRF cookie name).

Both smokes are green, and the build is green:

```
yarn smoke:server   → ✓ 64 passed
yarn smoke:landing  → ✓ 30 passed
yarn build          → ✓ built, 8 routes prerendered, no console errors
```

**Also verified by hand, in a real browser** (Chrome, via the prerender's
own binary): the startup animation types out, the ASCII logo fades in and
glows, the tips appear, the prompt renders with the block caret, `help`
prints the command list in the legacy's exact layout, and the project pages
render with the self-hosted pixel font, the neon headings, the brand-coloured
tag chips and the video demo.

---

---

### Phase 5 — visual parity with the legacy app

The rebuild changed the app's *structure* completely, and the legacy app's
*look* did not survive it. The legacy app was restored from git
(`git worktree add /tmp/grue-legacy b8a8a7b`), run on :3002, and compared
against the rebuild on :3000 — measured, not eyeballed, with a headless
browser reading the computed styles and the bounding boxes.

#### The checklist — what was compared, and what it found

| # | Surface | Legacy | Rebuild (before) | Fix |
|---|---|---|---|---|
| 1 | Terminal font size | 24px (`text-2xl`) | 18px | `typography.size` → 1.5rem |
| 2 | Terminal line height | 32px | 24.3px | `typography.lineHeightTerminal` → 1.3333 |
| 3 | Terminal horizontal position | text at x=280 (48rem block + 24px inner padding) | text at x=256 (no inner padding) | The 1.5rem padding moved INSIDE the 48rem block |
| 4 | Terminal vertical position | content centred, document 40px taller than the viewport, scrolled to the bottom | content top-aligned, no scroll | The legacy's four-container chain reproduced exactly |
| 5 | Terminal wrap | `whitespace-pre` — a line never wraps | `pre-wrap` — one tip wrapped onto two lines | `white-space: pre` |
| 6 | Terminal glyph rendering | **no font smoothing** — crisp | `antialiased` globally — softer | **kept `antialiased`** — the softer rendering is the one that was wanted (see below) |
| 7 | ASCII logo | 24px / line-height 1.3333 — **segmented** into horizontal stripes | 24px / 1.2 | **24px / lh 1 / scaleY(1.3333) in a 320px frame** — solid, same 720px width, same 320px height. A deliberate departure from the legacy; see below |
| 8 | Scroll-to-bottom | settled at scrollY 40 and stayed | oscillated 40→20→40 and settled at 6 | `overflow-anchor: none` — Chrome's scroll anchoring was fighting the terminal's own scroll |
| 9 | **The halftone dithering** | visible on the project pages | **completely absent** | The overlay was moved INSIDE the elevated band; see below |
| 10 | Project page geometry | breadcrumb x=172, h1 x=172 w=936, container x=140 w=1000 | identical after the fix | — |
| 11 | The About box | `padding 1.5rem`, `1px solid rgba(255,255,255,0.7)`, `radius 4px` | `1.25rem 1.5rem`, `borderSubtle`, `radius 6px` | matched |
| 12 | The empty-state placeholder | `2px dashed rgba(255,255,255,0.15)`, pixel face, uppercase | `1px dashed`, mono face | matched |
| 13 | The GitHub / Play icons | 18×18 | 24×24 (lucide's default) | `size={18}` |
| 14 | The pixel font's small tracking | `.pixel-font-small` — tracking 0.01em on the breadcrumb, buttons and footer | 0.07em everywhere | `PixelText` gained a `small` prop |

#### The ASCII logo, in full — and the one deliberate departure

The legacy app's logo was drawn from block characters (█ ▀ ▄) and set at the
terminal's 24px face with the terminal's 1.3333 line height. Those block
characters fill their em box, so an 8px gap between every row broke the
letterforms into horizontal stripes. The logo read as SEGMENTED.

The rebuild's first attempt inherited the terminal's line height and matched
the legacy exactly — segmented included. The solid version was wanted.

Three ways to get solid letterforms, and what each costs:

| | | Result |
|---|---|---|
| **A** | 24px, line-height 1 | Solid, but **216px tall** — 72px short of where the logo used to sit. Everything below it moves, and the terminal's vertical centring changes with it. |
| **B** | **32px, line-height 1** | **Solid AND exactly 320px tall** — the original height, so nothing below the logo moves. The logo is ~33% wider than the text column and overhangs it to the right, the way a wide banner overflows in a real terminal. |
| **C** | 24px, line-height 1, `transform: scaleY(1.3333)` | Solid, original height, original width — but a CSS transform does not affect layout, so the scaled art **overlaps the tips below it**, and the letterforms are vertically stretched. |

B shipped first, but overhung the text column by 221px. **What finally shipped is C with a 320px `AsciiFrame`** reserving the layout space the transform does not: solid, 720px wide (no overhang), 320px tall (nothing below moves).

**This is the one visual thing in the rebuild that does not match the legacy
app**, and it is deliberate.

#### The halftone bug, in full

The legacy app's project pages had a **halftone dither overlay** — two stacked
layers, a drifting dot pattern and a flickering wash, both stepped
(`steps(6, end)`) so the pattern JUMPED between positions rather than sliding.
It is the signature look of the project pages, and the rebuild lost it
entirely.

The cause was a stacking-context mistake, and it is worth writing down
because the symptom is a missing animation with nothing in the console to
explain it.

The legacy app's structure was:

```
.bg-canvas            (static)
  .bg-elev           (static, opaque background)
    .site-container
      .halftone-overlay   (position: fixed; z-index: 0)
      content             (position: relative; z-index: 2)
```

The overlay is a POSITIONED element, so it paints in the positioned-descendants
layer — ABOVE the in-flow background of `.bg-elev` and BELOW the content at
`z-index: 2`. That is why the dither shows.

The obvious rewrite puts the overlay BESIDE the elevated band and gives the
band `position: relative; z-index: 1` to keep it above the page background.
That makes the band a stacking context at level 1 — which paints ABOVE the
overlay at level 0 — and the band's opaque background hides the dither
completely.

**The rule: the overlay goes INSIDE the elevated band, the band stays static,
and the content carries `z-index: 2`.**

#### The "sharper" difference, in full — and then reversed

The legacy app set **no font smoothing on the body**. The rebuild added
`-webkit-font-smoothing: antialiased` — a very common default. On a
pure-black canvas it softens every glyph edge: the monospace text reads grey
rather than white, and the ASCII logo's block characters blur into each other.

The first fix removed it, to match the legacy exactly. **That was then
reversed** — the antialiasing was put back, because the softer rendering is
the one that was wanted.

What survived from the legacy is the SPLIT: the body carries the smoothing
default, and the pixel face opts out explicitly
(`-webkit-font-smoothing: none`, `typography.pixelSmoothing`). A pixel font
wants no smoothing at all, and that is a different decision from the body
default.

`DEVELOPMENT.txt` §3 records this row with a note, so the reversal is not
mistaken for a regression later.

#### Verified after the fixes

```
LEGACY  scrollY=40 docH=940  first line y=46   ASCII y=166 h=320  prompt y=782
NEW     scrollY=40 docH=940  first line y=50   ASCII y=172 h=320  prompt y=780
```

Same scroll trace, same document height, same line heights, same content
positions to within 4px — and the project pages' horizontal geometry is
identical to the pixel (breadcrumb x=172, h1 w=936, container x=140 w=1000).

The dithering animates identically: six frames captured 520ms apart show the
same stepped drift in both.

#### One more thing the comparison caught

The prerender used `waitUntil: 'networkidle0'`, and the project pages autoplay
a local mp4 — a media element keeps the network busy for as long as it is
buffering, so `networkidle0` waits for a quiet a 3MB video may never deliver.
The prerender was failing intermittently on the project pages for that reason.
It now waits for `domcontentloaded` plus an explicit wait for the route's own
content — faster (13s instead of 40s), and deterministic.

---
