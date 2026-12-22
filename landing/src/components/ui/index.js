/**
 * landing/src/components/ui/index.js
 *
 * The barrel for the reusable primitives.
 *
 * Pages and sections import from HERE, never from a file inside `ui/`
 * directly:
 *
 *   import { Button, Card, Terminal } from '../components/ui'    // ✅
 *   import { Button } from '../components/ui/Button'              // ❌
 *
 * That keeps refactors cheap — rename a file and the call sites do not
 * change — and it makes the surface area of `ui/` auditable in one place.
 *
 * What belongs in `ui/` (premier-tax §13.1):
 *   - It is GENERIC. No project vocabulary, no copy, no routes.
 *   - It does not import from `pages/`, `sections/`, `hooks/` or
 *     `context/`.
 *   - It contains no React state of its own, except where a primitive
 *     genuinely IS a control (the gallery's lightbox, the modal's
 *     keyboard handling) — lifting a widget's open-flag to a page would
 *     make every call site carry state for a widget.
 */

export { default as Button } from './Button.jsx'
export { default as CRTOverlay } from './CRTOverlay.jsx'
export { default as LogLine } from './LogLine.jsx'
export { default as Modal } from './Modal.jsx'
export { default as PixelText } from './PixelText.jsx'
export { default as Prompt } from './Prompt.jsx'
export { default as ScreenshotGallery } from './ScreenshotGallery.jsx'
export { default as TagChip } from './TagChip.jsx'
export { default as Terminal } from './Terminal.jsx'
export { default as VideoPlayer } from './VideoPlayer.jsx'
