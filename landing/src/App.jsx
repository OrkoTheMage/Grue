import { Routes, Route } from 'react-router-dom'
import config from './config'

/**
 * landing/src/App.jsx
 *
 * Phase 1 scaffold. The route table is replaced in phase 3, when the CLI
 * lands at `/` and the project, game and resume routes are built.
 *
 * What this placeholder proves, and why it is worth the two minutes it takes
 * to read: it renders `config`, so a missing env var fails here, at boot,
 * with a message naming the var — rather than failing later, in production,
 * as an undefined URL.
 */
export default function App() {
  return (
    <main style={{ fontFamily: 'ui-monospace, monospace', padding: '2rem' }}>
      <h1>Grue</h1>
      <p>Phase 1 scaffold — the CLI arrives in phase 3.</p>
      <dl>
        <dt>apiUrl</dt>
        <dd>{config.apiUrl || '(same origin)'}</dd>
        <dt>landingUrl</dt>
        <dd>{config.landingUrl}</dd>
        <dt>brand</dt>
        <dd>
          {config.brand.name} ({config.brand.domain})
        </dd>
      </dl>
      <Routes>
        <Route path="*" element={null} />
      </Routes>
    </main>
  )
}
