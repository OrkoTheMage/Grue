import { keyframes } from '@emotion/react'

/**
 * landing/src/styles/animations.js
 *
 * The shared keyframes, lifted out of the legacy CSS.
 *
 * Emotion's `keyframes()` returns a class name, so the same animation can
 * be used from more than one styled component without the keyframes being
 * declared twice.
 *
 * Every animation here respects `prefers-reduced-motion`. The legacy app
 * had one `prefers-reduced-motion` rule that turned the CRT off; the
 * rebuild honours the preference at the source — the animated elements ask
 * for `animation: none` under the preference — which is both more correct
 * and easier to audit than a blanket override.
 */

/**
 * The ASCII logo's glow. The legacy app animated the text-shadow between
 * two states, infinitely, alternating.
 */
export const glow = keyframes`
  from {
    text-shadow:
      0 0 10px rgba(255, 255, 255, 0.5),
      0 0 20px rgba(255, 255, 255, 0.3),
      0 0 30px rgba(255, 255, 255, 0.2);
  }
  to {
    text-shadow:
      0 0 15px rgba(255, 255, 255, 0.7),
      0 0 25px rgba(255, 255, 255, 0.5),
      0 0 35px rgba(255, 255, 255, 0.4);
  }
`

/**
 * The neon green glow behind the project pages' pixel headings.
 */
export const neonGlow = keyframes`
  from {
    text-shadow:
      0 0 10px rgba(57, 255, 20, 0.6),
      0 0 20px rgba(57, 255, 20, 0.4),
      0 0 30px rgba(57, 255, 20, 0.2);
  }
  to {
    text-shadow:
      0 0 15px rgba(57, 255, 20, 0.9),
      0 0 25px rgba(57, 255, 20, 0.6),
      0 0 35px rgba(57, 255, 20, 0.4);
  }
`

/**
 * The halftone overlay's slow drift. The legacy app stepped it in six
 * discrete positions rather than sliding — `steps(6, end)` is what gives
 * the print-like jump instead of a smooth pan.
 */
export const halftoneShift = keyframes`
  0%   { transform: translate(0, 0);          opacity: 0.38; }
  25%  { transform: translate(18px, 6px);     opacity: 0.52; }
  50%  { transform: translate(-12px, -10px);  opacity: 0.42; }
  75%  { transform: translate(10px, -4px);    opacity: 0.50; }
  100% { transform: translate(0, 0);          opacity: 0.38; }
`

/**
 * The halftone overlay's flicker — a second, subtler layer that pulses.
 */
export const halftoneFlicker = keyframes`
  0%   { background-color: rgba(255,255,255,0.02); opacity: 0.55; }
  12%  { background-color: rgba(230,230,230,0.03); opacity: 0.60; }
  25%  { background-color: rgba(200,200,200,0.035); opacity: 0.45; }
  37%  { background-color: rgba(220,220,220,0.03); opacity: 0.50; }
  50%  { background-color: rgba(180,180,180,0.04);  opacity: 0.60; }
  62%  { background-color: rgba(240,240,240,0.02); opacity: 0.50; }
  75%  { background-color: rgba(210,210,210,0.035); opacity: 0.58; }
  87%  { background-color: rgba(230,230,230,0.025); opacity: 0.48; }
  100% { background-color: rgba(255,255,255,0.02); opacity: 0.55; }
`

/**
 * The CRT overlay's flicker — the scanlines and the travelling line.
 */
export const flicker = keyframes`
  0% {
    opacity: 0.9;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
  }
  50% {
    opacity: 0.85;
    box-shadow: 0 0 8px rgba(255, 255, 255, 0.7);
  }
  100% {
    opacity: 0.9;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
  }
`

/**
 * The ASCII logo's fade-in, once the startup animation has typed it out.
 */
export const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`

export default { glow, neonGlow, halftoneShift, halftoneFlicker, flicker, fadeIn }
