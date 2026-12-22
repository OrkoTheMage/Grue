/**
 * landing/src/data/version.js
 *
 * The version, from ONE place.
 *
 * The root `package.json` is the version controller (the conventions §10).
 * The landing cannot import it — it is a different package, and the server
 * deploy is rooted elsewhere — so Vite reads it at build time and injects
 * the value as `__APP_VERSION__` (see `landing/vite.config.js`).
 *
 * The legacy app had the version in two places: `package.json` and a
 * hardcoded `Grue.sh v1.1.3` string inside the CLI component. They
 * drifted, and the CLI kept announcing a version the package.json did not
 * claim. There is no second copy to drift now.
 *
 * The `typeof` guard is a safety net, not a fallback: it covers the one
 * context where the define is absent — the smoke's esbuild bundle, which
 * passes its own define. In a real build the guard never fires.
 */

/* global __APP_VERSION__ */

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0'

export default APP_VERSION
