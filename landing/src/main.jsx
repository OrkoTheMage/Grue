import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

/**
 * landing/src/main.jsx
 *
 * ReactDOM root. Loads the global CSS and mounts <App /> inside the
 * BrowserRouter.
 *
 * `createRoot` (not `hydrateRoot`) is deliberate: the build-time prerender
 * writes fully-mounted HTML into `dist/<route>/index.html` so crawlers and
 * social platforms see real content, but the page is still a client-rendered
 * SPA that React mounts fresh. See landing/scripts/prerender.mjs.
 *
 * <StrictMode> is on, so every effect runs twice in development. The CLI's
 * startup animation guards against that with a ref — see
 * hooks/useTerminal.js.
 */
const root = createRoot(document.getElementById('root'))

root.render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
