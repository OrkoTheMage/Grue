/**
 * landing/src/data/tagColors.js
 *
 * The chip palettes for the project and game pages.
 *
 * These are the OFFICIAL brand colours of third-party technologies — JavaScript
 * yellow, React blue, Python blue. They are CONTENT, not design tokens, and
 * they stay literal here on purpose (recorded as a deliberate exception in
 * the project conventions §13, on premier-tax's *"shadow `rgba()` stays
 * literal"* precedent).
 *
 * The distinction that matters: the CHIP's shape is a `ui/` primitive and
 * reads its surface colours from `styles/colors.js`; the chip's COLOUR is
 * data, handed in by whoever renders the list. A missing entry falls back
 * to `defaultTag`.
 *
 * The `border` field is optional — the chip falls back to a transparent
 * border when a scheme does not name one.
 */

export const defaultTag = Object.freeze({
  bg: 'rgba(255, 255, 255, 0.1)',
  color: '#ffffff',
  border: 'rgba(255, 255, 255, 0.25)',
})

/** The palettes for the project pages' tags. */
export const projectTagColors = Object.freeze({
  JavaScript: { bg: '#f7df1e', color: '#1a1a00' },
  HTML: { bg: '#e34c26', color: '#ffffff' },
  CSS: { bg: '#264de4', color: '#ffffff' },
  React: { bg: '#61dafb', color: '#1a1a00' },
  Tailwind: { bg: '#38bdf8', color: '#1a1a00' },
  Vite: { bg: '#646cff', color: '#ffffff' },
  'Node.JS': { bg: '#3c873a', color: '#ffffff' },
  'Node.js': { bg: '#3c873a', color: '#ffffff' },
  CLI: { bg: '#2b2b2b', color: '#ffffff', border: 'rgba(255,255,255,0.25)' },
  ASCII: { bg: '#1a1a1a', color: '#ffffff', border: 'rgba(255,255,255,0.25)' },
  Python: { bg: '#3572A5', color: '#ffffff' },
  'Local Storage': { bg: '#ff7043', color: '#ffffff' },
  Markdown: { bg: '#4a90d9', color: '#ffffff' },
  LocalStorage: { bg: '#ff7043', color: '#ffffff' },
  neofetch: { bg: '#4a90d9', color: '#ffffff' },
})

/** The palettes for the game pages' tags. */
export const gameTagColors = Object.freeze({
  JavaScript: { bg: '#f7df1e', color: '#1a1a00' },
  Python: { bg: '#3572A5', color: '#ffffff' },
  'Browser Game': { bg: '#28a745', color: '#ffffff' },
  'Card Game': { bg: '#6f42c1', color: '#ffffff' },
  Multiplayer: { bg: '#007bff', color: '#ffffff' },
  'Text Adventure': { bg: '#d39e00', color: '#ffffff' },
  RPG: { bg: '#dc3545', color: '#ffffff' },
  CLI: { bg: '#2b2b2b', color: '#ffffff', border: 'rgba(255,255,255,0.25)' },
  ASCII: { bg: '#1a1a1a', color: '#ffffff', border: 'rgba(255,255,255,0.25)' },
  Management: { bg: '#6f42c1', color: '#ffffff' },
  'Idle Game': { bg: '#007bff', color: '#ffffff' },
  CPU: { bg: '#dc3545', color: '#ffffff' },
  Modes: { bg: '#fd7e14', color: '#ffffff' },
  'MUD-Inspired': { bg: '#20c997', color: '#1a1a00' },
  WIP: { bg: '#e83e8c', color: '#1a1a00' },
})

/**
 * The palette for one tag, or the fallback.
 *
 * The lookup is case-insensitive, because the two palettes disagree about
 * `Node.JS` vs `Node.js` and a tag typed either way should look the same.
 */
export const tagPalette = (tag, palette) =>
  palette[tag] ??
  Object.entries(palette).find(([key]) => key.toLowerCase() === tag.toLowerCase())?.[1] ??
  defaultTag

export default { projectTagColors, gameTagColors, defaultTag, tagPalette }
