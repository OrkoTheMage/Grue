# Grue — Post-Rebuild Provisioning Checklist

Everything the rebuild needs **from you**, in the order it has to happen, with
the exact values to enter. The rebuild itself needs none of it to start —
every step here is a deployment-time action.

> The dependency chain is strict:
> **Atlas → Railway → Vercel → Cloudflare.**
> Vercel's rewrite has to point at a Railway domain that already exists, and
> Cloudflare's records have to point at both.

---

## 0. Before you start — one value the rebuild needs from you

`landing/vercel.json` carries the rewrite that forwards `/api/*` to Railway:

```json
{ "source": "/api/:path*", "destination": "https://grue-api.up.railway.app/api/:path*" }
```

The hostname is **Railway's auto-generated public domain**, which Railway
derives from the service name. If Railway assigns something other than
`grue-api.up.railway.app`, this is a one-line change — I'll flag it in the
PR description and the README's deployment table so it's easy to find.

---

## 1. MongoDB Atlas — the database

The current cluster (`grue.gbty8.mongodb.net`) is gone, so this is a clean
slate. **One cluster, two databases.**

### 1.1 Create the cluster

| Field | Value |
|---|---|
| Provider | MongoDB (free tier / M0) |
| Region | Whichever is nearest your users |
| Cluster name | `grue` |
| Tier | M0 (free) — plenty for a portfolio |

### 1.2 Create the database user

| Field | Value |
|---|---|
| Username | `grue` |
| Password | **Generate it** — don't type one |
| Database User Privileges | **Read and write to any database** |

> The password goes into `MONGODB_URI` and nowhere else. It never enters the
> repo, never enters a `VITE_*` var, and never appears in a log line.

### 1.3 Network access — the one decision with a real tradeoff

The API will connect from Railway, and you'll connect from your own machine
for dev.

| Option | What it means |
|---|---|
| **A — allow `0.0.0.0/0`** | The Atlas credentials are the only barrier. Simplest; works with Railway's dynamic egress IPs for free. Standard on the free tier for a project this size. |
| **B — allowlist specific IPs** | Tighter. Needs Railway **static egress IPs**, which is a paid Railway feature — without it, the service's outbound IPs change and the connection breaks on the next deploy. Also add your own machine's IP for dev. |

**Recommendation: A**, with the understanding that the cluster holds only
grue's own data (usernames, password hashes, stats counters, a set of
discovered secrets) and nothing of value. If you'd rather be tight, do B and
buy the Railway static IPs.

### 1.4 The two connection strings

Atlas shows one connection string per database. Take the **SRV** form for each:

```
mongodb+srv://grue:<password>@grue.<xxxx>.mongodb.net/dev?retryWrites=true&w=majority
mongodb+srv://grue:<password>@grue.<xxxx>.mongodb.net/prod?retryWrites=true&w=majority
```

The only difference is `dev` vs `prod` in the path. The `retryWrites=true`
and `w=majority` parameters are **required** — Mongoose 8 uses transactions
and Atlas's free tier is a replica set, so omitting them causes writes to fail
with a confusing error.

### 1.5 What I need from you

- [ ] The **prod** connection string → Railway's `MONGODB_URI`
- [ ] The **dev** connection string → `.env.dev`

---

## 2. Railway — the API

### 2.1 Create the project and service

| Field | Value |
|---|---|
| Project name | `grue` |
| Service name | **`grue-api`** ← this is what names the public domain |
| Root directory | **`server/`** ← required; the service is rooted in the sub-directory |
| Build | Nixpacks (auto-detects Node) — no `railway.json`, no `Procfile` |
| Start command | `node src/index.js` (Nixpacks picks this up from `server/package.json`'s `start` script) |

### 2.2 Environment variables

Set these in the service's **Variables** tab.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | the **prod** connection string from §1.4 |
| `JWT_SECRET` | see below |
| `API_URL` | `https://grue-api.up.railway.app` (or whatever Railway assigns) |
| `LANDING_URL` | `https://grue.vercel.app` |
| `ALLOWED_ORIGINS` | `https://grue.vercel.app,https://grue.sh` |
| `PORT` | **don't set it** — Railway injects it |

**Generating `JWT_SECRET`:**

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

64 hex characters. It signs every session token, so it must be long, random,
and never committed. Rotating it logs everybody out — which is the correct
behaviour for a secret that should have leaked.

### 2.3 Deploy

Push the branch and Railway auto-deploys from the GitHub repo (connect it if
the new service isn't linked). Watch the deploy log for:

```
Server listening on port <PORT>
Connected to MongoDB
```

The API is then live at `https://grue-api.up.railway.app`.

### 2.4 What I need from you

- [ ] The Railway public domain (to confirm the rewrite target)
- [ ] The `JWT_SECRET` (or set it yourself — I never need to see it)

---

## 3. Vercel — the landing

**Reusing the existing `grue.vercel.app` project.**

### 3.1 Project settings

| Setting | Value |
|---|---|
| **Root Directory** | **`landing/`** ← the main change |
| Framework Preset | Vite (auto-detected) |
| Build Command | `yarn build` (or leave Vercel's default) |
| Output Directory | `dist` (Vercel's Vite default) |
| Install Command | `yarn install` |

### 3.2 Environment variables

| Variable | Value |
|---|---|
| `VITE_API_URL` | `/` ← **not empty** — see the note below |
| `VITE_LANDING_URL` | `https://grue.vercel.app` |

**The note on `VITE_API_URL=/`.** The landing calls `/api/*` on its **own
origin**; the Vercel rewrite forwards it to Railway. The value `/` means
"same-origin" — the config reader strips the trailing slash, so the client
builds `/api/auth/login` rather than `//api/auth/login`. It's deliberately
not an empty string: an empty value is the kind of thing a dashboard or a
deploy script silently drops, and `/` says the same thing while surviving
being copied, pasted, and round-tripped through a CLI.

### 3.3 The rewrite

`landing/vercel.json` ships with the API rule **before** the SPA fallback —
Vercel matches rewrites in order, first match wins:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://grue-api.up.railway.app/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### 3.4 What I need from you

- [ ] Root directory set to `landing/`
- [ ] The two `VITE_*` variables set

---

## 4. Cloudflare — DNS

This is the **later** phase — `grue.sh` isn't live yet, and nothing in the
rebuild depends on it. When you're ready:

| Record | Name | Target | Proxy |
|---|---|---|---|
| A / CNAME | `@` (or `grue.sh`) | Vercel — Vercel gives you the exact target after you add the domain to the project | Proxied (orange) is fine |
| CNAME | `api` | `grue-api.up.railway.app` | **DNS only (grey)** — see below |

**Why `api.grue.sh` should be DNS-only:** Cloudflare's proxy terminates TLS
and re-origins the request, which puts a second hop between the browser and
Express. That hop is mostly harmless, but it can alter headers and caching
behaviour, and the API's `Set-Cookie` attributes and `Cache-Control:
no-store` are load-bearing here. DNS-only keeps Railway's response headers
exactly as Express set them.

**Order:** add the custom domain to Vercel first (it tells you the CNAME
target and verifies ownership), then point the Cloudflare record at it.

---

## 5. Local environment files

Two files at the repo root, both gitignored, both created from
`.env.example`:

| File | Contents |
|---|---|
| `.env.dev` | `MONGODB_URI` = the **dev** string · `VITE_API_URL=/` · `VITE_LANDING_URL=http://localhost:3000` · `LANDING_URL=http://localhost:3000` · `ALLOWED_ORIGINS=http://localhost:3000` · `API_URL=http://localhost:5000` · `JWT_SECRET` = a locally generated one · `PORT=5000` · `NODE_ENV=development` |
| `.env.prod` | the **prod** string · `VITE_API_URL=/` · `VITE_LANDING_URL=https://grue.vercel.app` · `LANDING_URL=https://grue.vercel.app` · `ALLOWED_ORIGINS=https://grue.vercel.app,https://grue.sh` · `API_URL=https://grue-api.up.railway.app` · `JWT_SECRET` = the **same** one as Railway's · `PORT=5000` · `NODE_ENV=production` |

You can either fill these in yourself, or give me the two connection strings
and the Railway domain and I'll write them.

---

## 6. Git and the merge

```
feature/rebuild  →  dev  →  main
```

- [ ] Push `feature/rebuild` to origin
- [ ] PR `feature/rebuild` → `dev`
- [ ] After the deploys are green: PR `dev` → `main`, squash-merge with the
      version tag `v2.0.0`

Vercel and Railway both auto-deploy from the connected GitHub repo, so the
PR is the deploy.

---

## 7. Verifying the production deploy

Two smoke scripts, both runnable against a live URL:

```sh
# the API — creates a test user, exercises the whole auth + stats + secrets
# round-trip, then deletes everything it created
MONGODB_URI='<the prod connection string>' \
  yarn smoke:server --url=https://grue-api.up.railway.app

# the landing — renders every route, walks every element, checks the media
yarn smoke:landing --url=https://grue.vercel.app
```

`MONGODB_URI` is what lets the API smoke delete the throwaway account it
creates. Without it the account is left behind and the summary says so.

**Two things to expect from a remote API smoke:**

- It spends the server's rate-limit budget for your IP — about six register
  attempts and fifteen login attempts — so **you will not be able to sign in
  again for ~15 minutes** afterwards. That is the limiter doing its job.
- The throwaway account is named `smoke-<random>`, so it is easy to find
  and remove by hand if the cleanup does not run.

Locally, `yarn smoke:server` needs no database and no running server: it
starts an ephemeral MongoDB, boots the real API in-process, and tears
everything down when it is done.

---

## 8. Later, when `grue.sh` is live

**No code change is required.** The rewrite target stays
`grue-api.up.railway.app` forever, because `api.grue.sh` will be a *custom
domain on the same Railway service*.

| Step | Where | Code change |
|---|---|---|
| Add `grue.sh` to the Vercel project | Vercel → Settings → Domains | none |
| Point the `grue.sh` DNS record at Vercel | Cloudflare | none |
| Add `api.grue.sh` to the Railway service | Railway → Service → Networking | none |
| Point the `api` DNS record at Railway | Cloudflare | none |
| Update `VITE_LANDING_URL` + `LANDING_URL` | Vercel + Railway + the two local env files | none — env values only |

`https://grue.sh` and `https://api.grue.sh` share the registrable domain
`grue.sh`, so if you ever want the landing to call the API **directly** rather
than through the rewrite, `SameSite=None` + a `Domain=.grue.sh` cookie works
the way it does in premier-tax. That's a documented one-line switch, not
something to plan for now.

---

## 9. Things I do **not** need from you

- The old Atlas cluster's deletion — it's already gone
- Any DNS record, until you want `grue.sh` live
- The `JWT_SECRET` value itself — set it in Railway and (optionally) in
  `.env.prod`; I never need to read it
- A Mailpit, SMTP account, Resend key, or DKIM records — **grue does not and
  will not deal with email**
- A MongoDB local install — Atlas covers dev too
- A Cloudflare account for the build — the build only needs Vercel

---

## 10. The one coordination item

`public/` becomes `landing/public/` in phase 1 of the rebuild. **Any new
assets should be written to `landing/public/` from that point on**, not to
`public/`.

If the other harness commits files to the old `public/` after the move, those
files will reappear on `dev` when `feature/rebuild` merges, and will need
moving across. It's a one-line `git mv` each, but it's easier to avoid.
