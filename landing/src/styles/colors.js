/**
 * landing/src/styles/colors.js
 *
 * Every colour in the app, in one place.
 *
 * The rule (premier-tax §13.1): **a colour a styled component asks for must
 * exist here.** A missing token resolves to nothing and the surface renders
 * invisible — which is exactly the class of bug this file exists to prevent.
 *
 * The values are the legacy app's, lifted out of Tailwind utility classes
 * and the hand-written CSS. `text-green-400` becomes `colors.prompt`,
 * `text-blue-500` becomes `colors.accent`, and so on — the rendered result
 * is identical, but the colour now has a name that says what it is for.
 *
 * `Object.freeze` so a styled component can't reassign a token at runtime.
 *
 * The plain CSS layer (`index.css`) mirrors a small subset of these as CSS
 * custom properties — it cannot import this file — and each duplicated
 * value carries a "Mirrors … -> token" comment. A value that does not match
 * the token it names is still a bug.
 */

export const colors = Object.freeze({
  // ── Surfaces ───────────────────────────────────────────────────────────────
  /** The terminal's black. */
  canvas: '#000000',

  /** The project pages' near-black — one step off pure black. */
  pageCanvas: '#050608',

  /** The elevated band behind a project page's content. */
  surface: '#090b0d',

  /** The scrim behind a modal. */
  scrim: 'rgba(0, 0, 0, 0.9)',

  /** A row's hover wash, in the mobile file tree. */
  surfaceHover: 'rgba(255, 255, 255, 0.1)',

  /** The button label colour when a solid button is hovered. */
  surfaceInverse: '#ffffff',

  // ── Text ───────────────────────────────────────────────────────────────────
  textPrimary: '#ffffff',
  textSecondary: 'rgba(255, 255, 255, 0.5)',
  textMuted: '#9ca3af',
  textFaint: '#6b7280',

  // ── Terminal semantics ─────────────────────────────────────────────────────
  /** The `user@system:` prompt, and the CLI's own output. */
  prompt: '#4ade80',

  /** Headings, links, and the blue output the commands print. */
  accent: '#3b82f6',

  /** The lighter blue the mobile file tree uses for its paths. */
  accentLight: '#60a5fa',

  /** A secret has been found. */
  warning: '#fde047',

  /** A refusal, or something the grue will not do. */
  danger: '#ef4444',

  // ── The project pages' neon green ──────────────────────────────────────────
  /** The glow behind a pixel-font heading. */
  neon: '#39ff14',

  // ── Borders ────────────────────────────────────────────────────────────────
  borderSubtle: 'rgba(255, 255, 255, 0.15)',
  borderFaint: 'rgba(255, 255, 255, 0.25)',
  borderStrong: 'rgba(255, 255, 255, 0.7)',
  borderBright: 'rgba(255, 255, 255, 0.8)',

  // ── The CRT overlay ────────────────────────────────────────────────────────
  /** The scanlines. */
  crtLine: 'rgba(255, 255, 255, 0.2)',

  /** The travelling horizontal line's core. */
  crtSweep: 'rgba(255, 250, 250, 0.3)',

  /** The travelling horizontal line's edges. */
  crtSweepFade: 'rgba(255, 0, 0, 0)',

  // ── The halftone overlay on the project pages ──────────────────────────────
  halftoneDot: 'rgba(255, 255, 255, 0.22)',
  halftoneDotSoft: 'rgba(255, 255, 255, 0.14)',
  halftoneWash: 'rgba(250, 250, 248, 0.04)',

  // ── The ASCII logo's glow ──────────────────────────────────────────────────
  asciiGlowSoft: 'rgba(255, 255, 255, 0.5)',
  asciiGlowMedium: 'rgba(255, 255, 255, 0.3)',
  asciiGlowFaint: 'rgba(255, 255, 255, 0.2)',

  // ── Buttons ────────────────────────────────────────────────────────────────
  /** The GitHub button's resting surface. */
  githubSurface: '#24292e',

  /** The GitHub button's surface on hover — it inverts to white. */
  githubSurfaceHover: '#ffffff',

  /** The Play button's surface on hover — GitHub green. */
  playSurface: '#28a745',

  // ── Placeholders ───────────────────────────────────────────────────────────
  /** The empty-state panel's wash — a "nothing here yet" surface. */
  surfaceWash: 'rgba(255, 255, 255, 0.05)',

  /** The empty-state panel's ghost text. */
  textGhost: 'rgba(255, 255, 255, 0.3)',
})

export default colors
