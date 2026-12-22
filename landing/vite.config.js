import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * landing/vite.config.js
 *
 * The landing's build config.
 *
 * envDir
 *   Points at the REPO ROOT, not this directory. The env files
 *   (`.env.dev` / `.env.prod`) live at the root so the server and the
 *   landing read the same contract from one place. On Vercel the root
 *   directory is `landing/` and the env files are not uploaded (they are
 *   gitignored), so the `VITE_*` values arrive as build-time environment
 *   variables instead — Vite reads those from `process.env` all the same.
 *
 * server.port / strictPort
 *   The landing's dev port is fixed at 3000 and `strictPort` is on, so a busy
 *   port fails loudly instead of silently moving to 3001 — the server's CORS
 *   allowlist names 3000, and a moved port would silently fail CORS.
 *
 * server.proxy
 *   `/api/*` forwards to the API. The port follows `process.env.PORT`, which
 *   `scripts/dev.js` allocates and injects into every child's environment, so
 *   the proxy always points at the port the server actually bound.
 *
 *   The `/api` prefix is identical on both sides of the hop in development
 *   AND in production (the Vercel rewrite in landing/vercel.json maps
 *   `/api/:path*` to the API's own `/api/:path*`), so no path rewriting is
 *   needed here. The landing's client always calls `/api/...` on its own
 *   origin — `VITE_API_URL=/` means same-origin.
 */
export default defineConfig({
  plugins: [react()],
  envDir: '../',
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': {
        target: `http://localhost:${process.env.PORT || 5000}`,
        changeOrigin: true,
      },
    },
  },
})
