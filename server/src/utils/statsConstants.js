/**
 * server/src/utils/statsConstants.js
 *
 * The stat counters a user accrues, in one place.
 *
 * `STAT_KEYS` is the authoritative list. The Mongoose schema builds its
 * `stats` sub-document from it and the stats route validates an incoming
 * stat name against it, so a counter can never exist without a default and
 * a default can never exist without a name.
 *
 * `secretsFound` is incremented by the secret route rather than by a
 * command, and `gamesPlayed` is carried for the stats display but is not
 * bumped by anything the CLI currently offers — the legacy app had the same
 * field with the same behaviour, and adding a command that increments it
 * would be a new feature rather than a rebuild.
 */

export const STAT_KEYS = Object.freeze([
  'diceRolled',
  'magic8ballUsed',
  'coinsFlipped',
  'gamesPlayed',
  'secretsFound',
])

export const STAT_DEFAULTS = Object.freeze(
  Object.fromEntries(STAT_KEYS.map((key) => [key, 0])),
)

/**
 * Whether a stat name is one the server knows about.
 *
 * The stats route calls this instead of trusting the request body. A name
 * that is not in the list is not a counter — it is a key the caller wants
 * written into the user's document.
 */
export const isStatKey = (value) =>
  typeof value === 'string' && STAT_KEYS.includes(value)
