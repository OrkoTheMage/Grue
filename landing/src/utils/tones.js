import { colors } from '../styles/colors.js'

/**
 * landing/src/utils/tones.js
 *
 * The tones a log line can carry, and the colour each one maps to.
 *
 * The command handlers in `utils/commands/` return STRUCTURED entries —
 * `{ text, tone }` — rather than JSX. That keeps them pure: a command
 * handler is a function that decides what to say, not a component that
 * decides how it looks. The rendering is `ui/LogLine.jsx`'s job.
 *
 * The tone names are the contract between the two halves, so they live
 * here rather than in either one.
 */

export const TONES = Object.freeze({
  /** Plain terminal output. */
  default: 'default',
  /** Headings, links, the blue output the commands print. */
  accent: 'accent',
  /** The lighter blue the file tree's paths use. */
  accentLight: 'accentLight',
  /** The prompt's own green, and success. */
  prompt: 'prompt',
  /** A secret has been found. */
  warning: 'warning',
  /** A refusal. */
  danger: 'danger',
  /** Secondary text — the separator between a command and its description. */
  muted: 'muted',
  /** The faintest text. */
  faint: 'faint',
})

/**
 * The tone → colour map.
 *
 * Every entry here is a token from `styles/colors.js`. A tone with no
 * colour would render the line invisible, which is exactly the failure the
 * token file exists to prevent.
 */
export const toneColors = Object.freeze({
  [TONES.default]: colors.textPrimary,
  [TONES.accent]: colors.accent,
  [TONES.accentLight]: colors.accentLight,
  [TONES.prompt]: colors.prompt,
  [TONES.warning]: colors.warning,
  [TONES.danger]: colors.danger,
  [TONES.muted]: colors.textSecondary,
  [TONES.faint]: colors.textFaint,
})

export default { TONES, toneColors }
