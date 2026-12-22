/**
 * server/src/utils/secretsConstants.js
 *
 * The list of discoverable secrets — the easter eggs the CLI hides.
 *
 * The server's copy is the AUTHORITATIVE one: the secret route refuses a
 * name that is not in this list, so the `discoveredSecrets` map can only
 * ever hold known keys.
 *
 * The landing carries its own copy in `landing/src/data/secrets.js` (with
 * the display labels the server has no business knowing about). The two
 * are a deliberate mirror — the trees never import each other, because
 * there are no workspaces and the server deploy is rooted at `server/`.
 * The server smoke compares the two lists so they cannot drift; a secret
 * the landing knows about but the server does not would be discovered,
 * announced to the visitor, and then silently discarded.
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
 * Whether a secret name is one the server knows about.
 *
 * The secret route calls this before writing anything. The check exists
 * because `discoveredSecrets` is a Map whose keys come from the client —
 * without it, any caller could write arbitrary keys into a user's document.
 */
export const isSecretName = (value) =>
  typeof value === 'string' && SECRET_NAMES.includes(value)
