/**
 * landing/src/data/secrets.js
 *
 * The fourteen secrets the CLI hides.
 *
 * A DELIBERATE MIRROR of `server/src/utils/secretsConstants.js`. The trees
 * never import each other — there are no workspaces, and the server deploy
 * is rooted at `server/` — so the two copies are kept in lockstep by hand
 * and compared by the server smoke (`yarn smoke:server`), which fails if
 * they drift.
 *
 * Why the drift matters: a secret the landing knows about but the server
 * does not would be discovered by the visitor, announced to them with
 * "You found a secret!", and then silently discarded by the API — which
 * refuses a name it does not recognise.
 *
 * The labels here are display copy the server has no business knowing
 * about. The NAMES are the contract.
 */

export const SECRET_NAMES = Object.freeze([
  'xyzzy',
  'inventory',
  'wait',
  'examine',
  'direction',
  'light',
  'sudo',
  'help',
  'touch',
  'rm',
  'man',
  'mkdir',
  'cp',
  'df',
])

/**
 * What each secret is, for the visitor who finds one.
 *
 * The legacy app announced discoveries with a bare "You found a secret!" —
 * it never said WHICH one. This table keeps the announcement the same but
 * records what each secret was, so the CLI can name it without changing
 * the announcement's shape.
 */
export const SECRET_LABELS = Object.freeze({
  xyzzy: 'A familiar word in an unfamiliar place.',
  inventory: 'You looked at what you are carrying.',
  wait: 'You let the moment pass.',
  examine: 'You looked closer.',
  direction: 'You tried to go somewhere.',
  light: 'You lit a match.',
  sudo: 'You asked for more power than you have.',
  help: 'You asked for help.',
  touch: 'You tried to create something.',
  rm: 'You tried to destroy something.',
  man: 'You looked for the manual.',
  mkdir: 'You tried to make a directory.',
  cp: 'You tried to copy something.',
  df: 'You tried to read the disk.',
})

export default { SECRET_NAMES, SECRET_LABELS }
