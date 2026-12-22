import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Project from './pages/Project.jsx'
import Resume from './pages/Resume.jsx'
import NotFound from './pages/NotFound.jsx'

/**
 * landing/src/App.jsx
 *
 * The route table.
 *
 * `/` is the CLI. `/resume` is the resume. `/:slug` is a project or a
 * game. Everything else is the catch-all.
 *
 * React Router ranks a static route above a dynamic one, so `/resume`
 * resolves to the resume page and NOT to the `/:slug` route — which is
 * what the legacy app's file-based routing did too.
 *
 * `BrowserRouter` is provided in `main.jsx`, not here, so the router and
 * the providers stay in one place.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/resume" element={<Resume />} />
      <Route path="/:slug" element={<Project />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
