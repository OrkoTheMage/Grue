/**
 * landing/src/styles/typography.js
 *
 * The type scale and the two font stacks.
 *
 * Two families, and they do different jobs:
 *
 *   mono   — the terminal. Everything the CLI prints, and the mobile file
 *            tree. A system monospace stack: no download, no flash, and it
 *            renders identically on every platform.
 *   pixel  — the project pages' headings. "Press Start 2P", SELF-HOSTED
 *            from `public/fonts/PressStart2P-Regular.woff2`.
 *
 * Why self-hosted rather than a Google Fonts `<link>`: the legacy app
 * pulled the font from Google at runtime, which cost a DNS lookup, a
 * connection and a render delay on every page load, and put a third party
 * in the critical path of the site's first paint. The woff2 is 12 KB and
 * lives in the repo — the `font-display: swap` declaration in index.css
 * keeps the text visible while it loads.
 */

export const typography = Object.freeze({
  /** The terminal's face. */
  mono: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace`,

  /** The project pages' pixel face. */
  pixel: `'Press Start 2P', ui-monospace, monospace`,

  /**
   * The pixel face's rendering rules, lifted out of the legacy CSS.
   * `pixel-font` and `pixel-font-small` were the same family with
   * different letter-spacing — the small variant loosens the tracking
   * because the body-size text in that face is unreadable at 0.07em.
   */
  pixelSmoothing: `-webkit-font-smoothing: none; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeSpeed;`,

  /** The headings' letter-spacing. */
  pixelTracking: '0.07em',

  /** The small pixel text's letter-spacing. */
  pixelTrackingSmall: '0.01em',

  /** The terminal's body size. */
  size: '1.5rem',

  /**
   * The terminal's line height.
   *
   * 32px on a 24px face — the ratio Tailwind's `text-2xl` uses, and the
   * legacy app's. The terminal's readability depends on it: the log lines
   * are 32px tall with a 8px gap, and at anything tighter they crowd.
   */
  lineHeightTerminal: 1.3333,

  /** The terminal's small print. */
  sizeSmall: '0.875rem',

  /** The project pages' body size. */
  sizeBody: '1rem',

  /** The project pages' body line-height. */
  lineHeightBody: 1.85,

  /** The project pages' lead paragraph line-height. */
  lineHeightLead: 1.75,

  /** The empty-state placeholder's label size. */
  sizePlaceholder: '0.6rem',
})

export default typography
