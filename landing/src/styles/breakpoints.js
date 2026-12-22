/**
 * landing/src/styles/breakpoints.js
 *
 * The width rules, in one place.
 *
 * The rule (premier-tax §13.1): **a width-based media query comes from this
 * file, never a raw `@media` width.** The token exists so a page's phone
 * rule and the shared `ui/` primitives' phone rule cannot disagree about
 * the width.
 *
 * Grue is not a responsive site in the usual sense. It has exactly TWO
 * width rules, both inherited from the legacy app:
 *
 *   mobile  (≤640px) — the legacy app's only media query. It collapsed the
 *                     project pages' padding and the terminal's type size.
 *   tablet  (≤1024px) — where the screenshot gallery drops from three
 *                     columns to two.
 *
 * The mobile path for the CLI itself is NOT a width rule — it is a device
 * capability check (`useTouchDevice`), because a touch device with a
 * physical keyboard is still perfectly able to type commands.
 */

export const breakpoints = Object.freeze({
  mobile: '640px',
  tablet: '1024px',
})

/**
 * The media query strings, ready to interpolate into a styled component.
 *
 * `media.mobile` is "at most 640px wide". `media.tablet` is "at most
 * 1024px wide" — which INCLUDES mobile, so a tablet rule that needs to
 * apply to phones too must come after the mobile rule in the same block.
 */
export const media = Object.freeze({
  mobile: `@media (max-width: ${breakpoints.mobile})`,
  tablet: `@media (max-width: ${breakpoints.tablet})`,
})

export default breakpoints
