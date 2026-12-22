/**
 * server/src/utils/authConstants.js
 *
 * The server's authentication rules, in one place. Every reader of these
 * values imports them from here — nothing restates a rule.
 *
 * The name rules and the password rules are ADDITIONS the rebuild makes.
 * The legacy app took any string as a username and any string as a
 * password. Three things forced a floor:
 *
 *   - bcryptjs silently truncates at 72 BYTES, so a longer password is
 *     hashed as if it were shorter — two different passwords would open the
 *     same account. The maximum is enforced rather than discovered.
 *   - The username is rendered into the terminal prompt and into
 *     `/home/<name>`. An unconstrained string can put control characters
 *     there, and the prompt is the one surface every visitor sees.
 *   - `name` carries a UNIQUE index, so "case-insensitively the same name"
 *     has to be one account, not two that differ only in case.
 *
 * See the `name` normalisation note in models/User.js for the last one.
 */

import { JWT_EXPIRES_IN, JWT_EXPIRES_IN_MS } from './jwtConstants.js'

// ── Username ─────────────────────────────────────────────────────────────────

export const NAME_MIN_LENGTH = 3
export const NAME_MAX_LENGTH = 32

// Letters, digits, underscore and hyphen. Deliberately narrow — the name
// appears in the terminal prompt, in `/home/<name>`, and in the resume's
// greeting.
export const NAME_PATTERN = /^[A-Za-z0-9_-]+$/

// ── Password ─────────────────────────────────────────────────────────────────

export const PASSWORD_MIN_LENGTH = 8

// bcryptjs's own limit, in BYTES (not characters). A multi-byte character
// can push a 40-character password past 72 bytes, which is why this is
// checked against the encoded length rather than the string length.
export const PASSWORD_MAX_BYTES = 72

// ── Session ──────────────────────────────────────────────────────────────────

// One window for the token and the cookie: the JWT's `exp` and the cookie's
// `maxAge` are set from the same number, so the cookie never outlives the
// token it carries and the client is never left holding a cookie the server
// has already expired.
//
// A visitor who logs into the CLI to hunt the 14 secrets should not be
// signed out between sittings, so the window is a week.
export { JWT_EXPIRES_IN, JWT_EXPIRES_IN_MS }

// ── Rate limits ──────────────────────────────────────────────────────────────

// The login limiter is the one that matters: it is what stops a password
// spray against a known username. 10 attempts per 15 minutes per IP.
//
// The register limiter is looser per window but longer — registering
// creates an account, and a legitimate visitor who mistypes their password
// twice at the confirm step should not be locked out.
//
// 20 per hour is deliberately generous for a NAT'd address (an office, a
// school, a conference) where many people share one IP, and still stops
// bulk account creation. The smoke spends six of these; see the note in
// scripts/smoke-server.mjs.
export const LOGIN_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  limit: 10,
}

export const REGISTER_RATE_LIMIT = {
  windowMs: 60 * 60 * 1000,
  limit: 20,
}
