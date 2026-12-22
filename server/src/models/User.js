import mongoose from 'mongoose'
import { STAT_KEYS, STAT_DEFAULTS } from '../utils/statsConstants.js'

/**
 * server/src/models/User.js
 *
 * The one document type the API has. A user carries their identity, their
 * password hash, their stat counters and the set of secrets they have
 * found.
 *
 * The counters and the secrets live ON the user document rather than in
 * collections of their own. That is deliberate: the stats are always read
 * and written together with the account, the total number of documents is
 * one per visitor, and there is no join to get wrong.
 */

const statsSchema = new mongoose.Schema(
  Object.fromEntries(
    STAT_KEYS.map((key) => [key, { type: Number, default: STAT_DEFAULTS[key], min: 0 }]),
  ),
  { _id: false },
)

const userSchema = new mongoose.Schema(
  {
    // The account's handle — what the CLI shows in its prompt and in
    // `/home/<name>`. Unique, so two accounts cannot share a name.
    //
    // The name is stored as typed (trimmed). It is NOT lower-cased, because
    // grue has no privileged role for a name to impersonate — the only
    // thing a name grants is access to its own stats and secrets.
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
    },

    // The bcrypt hash. NEVER the plaintext — the route layer hashes before
    // it gets here, and the JSON transform below strips the field from
    // every serialised user so a route that returns a document by mistake
    // cannot leak it.
    passwordHash: {
      type: String,
      required: true,
    },

    // The stat counters. The schema is generated from STAT_KEYS, so a
    // counter cannot exist without a default and a default cannot exist
    // without a counter.
    stats: { type: statsSchema, default: () => ({}) },

    // Which secrets this account has found. A Map of name → true. The
    // route layer refuses a name that is not in SECRET_NAMES, so the keys
    // are always known ones.
    discoveredSecrets: {
      type: Map,
      of: Boolean,
      default: () => new Map(),
    },
  },
  { timestamps: true },
)

// ── Serialisation ───────────────────────────────────────────────────────────
// `passwordHash` is removed from every JSON serialisation. Without this, a
// route that returned a whole document — even by accident — would hand out
// the hash. `discoveredSecrets` is a Map, which serialises to `{}`; it is
// converted to a plain object so the client receives the names.
userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash
    if (ret.discoveredSecrets instanceof Map) {
      ret.discoveredSecrets = Object.fromEntries(ret.discoveredSecrets)
    }
    return ret
  },
})

// `unique: true` on the `name` path declares the index; Mongoose builds it
// in the background. `User.init()` at boot (see src/index.js) is what makes
// sure it exists in a database that predates it.
//
// Declaring it a second time with `schema.index()` would be a duplicate —
// Mongoose warns about exactly that, and the second declaration adds
// nothing.

export const User = mongoose.model('User', userSchema)

export default User
