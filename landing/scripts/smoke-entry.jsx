import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App.jsx'
import { AuthProvider } from '../src/context/AuthContext.jsx'

/**
 * landing/scripts/smoke-entry.jsx
 *
 * The landing smoke's entry point.
 *
 * It mirrors `src/main.jsx` with ONE difference: `MemoryRouter` instead of
 * `BrowserRouter`, so the smoke can render a specific route without a
 * server and without touching the URL bar. MemoryRouter also keeps the
 * history state by REFERENCE, which is what makes a router-state check
 * meaningful — a browser's `pushState` CLONES the state it is given, so a
 * hand-off compared by identity passes in a smoke and fails in every real
 * browser.
 *
 * The `path` argument is how the smoke renders one route at a time.
 *
 * This file is COMMITTED, not written at runtime: it is part of the test
 * harness, and a harness that assembles itself is a harness that breaks
 * silently. Only the bundle it produces is temporary.
 */
export function render(container, path = '/') {
  const root = createRoot(container)

  root.render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </StrictMode>,
  )

  return root
}
