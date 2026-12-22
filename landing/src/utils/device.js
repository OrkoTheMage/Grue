/**
 * landing/src/utils/device.js
 *
 * Device capability checks.
 *
 * The legacy app had three: `isMobile`, `isTablet` and
 * `usesOnScreenKeyboard`. Only the third was ever used.
 *
 * `usesOnScreenKeyboard` is what decides between the CLI and the mobile
 * file tree — and it is deliberately NOT a width check. A touch device
 * with a physical keyboard is perfectly able to type commands, and a
 * narrow desktop window is perfectly able to use the CLI. What the check
 * actually asks is: "does this device have a virtual keyboard that would
 * cover the terminal?"
 */

/**
 * Whether the device likely uses an on-screen keyboard.
 *
 * Four signals, any of which is enough:
 *
 *   - a narrow screen (below 1024px)
 *   - a mobile user agent
 *   - touch capability
 *   - a coarse pointer (a finger rather than a mouse)
 *
 * On the touch signal
 *   The legacy app tested `'ontouchstart' in window`. That test is
 *   UNRELIABLE, and it is the reason this file has a note rather than a
 *   one-liner: `ontouchstart` is part of the `GlobalEventHandlers` mixin,
 *   which every browser mixes into `window`, so the property is present
 *   whether or not the device has a touchscreen. MDN says so outright:
 *   "'ontouchstart' in window is not a reliable way to detect touch
 *   support."
 *
 *   `navigator.maxTouchPoints` is the recommended test, and it is what
 *   this uses. A desktop browser reports 0; a touchscreen reports the
 *   number of simultaneous touch points it supports.
 *
 *   The legacy app's own `isMobile()` had the same check, but ANDed it
 *   with a size or user-agent condition — so it was not fooled. Only
 *   `usesOnScreenKeyboard()` used it alone.
 */
export const usesOnScreenKeyboard = () => {
  if (typeof window === 'undefined') return false

  const isSmallScreen = window.innerWidth < 1024

  const isMobileDevice =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    )

  const hasTouch = navigator.maxTouchPoints > 0

  const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false

  return isSmallScreen || isMobileDevice || hasTouch || hasCoarsePointer
}

export default { usesOnScreenKeyboard }
