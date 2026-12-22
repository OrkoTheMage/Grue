import mongoose from 'mongoose'
import config from './config.js'
import app from './app.js'
import { User } from './models/User.js'

/**
 * server/src/index.js
 *
 * The API's entry point: connect to MongoDB, then listen.
 *
 * The Express app itself lives in src/app.js, which exports it without
 * listening — that is what lets the smoke boot the real app in-process
 * against an ephemeral database.
 *
 * Order matters here. The database is connected BEFORE the port is bound,
 * so a request can never arrive at a server that has no database. The
 * unique index on `name` is built before the port is bound too, so the
 * first two visitors cannot race each other into a duplicate account.
 */

const connect = async () => {
  // Mongoose's default `strictQuery` behaviour differs between versions;
  // setting it explicitly keeps the query filter behaviour stable.
  mongoose.set('strictQuery', true)

  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  })

  // Build the declared indexes — in particular the UNIQUE index on
  // `name`. `User.init()` creates what is missing WITHOUT dropping
  // anything, which is the safe half of `syncIndexes()`.
  await User.init()

  // The legacy app's `db.collection('users')` wrote documents whose
  // `discoveredSecrets` was a plain object and whose `stats` might be
  // absent. Mongoose reads those fine — the defaults fill in the gaps.
  // Nothing to migrate: the previous cluster no longer exists.

  app.listen(config.port, () => {
    console.log(
      `[grue-api] listening on port ${config.port} (${config.env}) — ` +
        `landing ${config.landingUrl}, api ${config.apiUrl}`,
    )
  })
}

/**
 * Shut down cleanly.
 *
 * Railway sends SIGTERM when it stops a deployment or scales the service
 * down. Without a handler, the process is killed mid-request and Mongo
 * logs a connection reset. Closing the Mongoose connection first lets the
 * in-flight work finish.
 */
const shutdown = (signal) => {
  console.log(`[grue-api] ${signal} received — closing the database connection`)
  mongoose.connection.close(false).then(
    () => process.exit(0),
    () => process.exit(1),
  )
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

connect().catch((err) => {
  // The most common cause of a failure here is a MONGODB_URI that names a
  // cluster that does not exist — a placeholder, a typo, or the old
  // cluster that was taken down. The raw DNS error does not say which
  // variable is wrong, so say it.
  const isDns = err.code === 'ENOTFOUND' || err.name === 'MongoNetworkError'
  console.error(
    '[grue-api] failed to start:',
    isDns
      ? `could not reach the MongoDB cluster in MONGODB_URI (${err.message})`
      : err,
  )
  process.exit(1)
})
