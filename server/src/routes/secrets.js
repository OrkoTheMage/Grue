import { Router } from 'express'
import { User } from '../models/User.js'
import { authenticate } from '../middleware/auth.js'
import { secretNameValidator, validate } from '../utils/validation.js'

/**
 * server/src/routes/secrets.js
 *
 * The secret hunt — the easter eggs the CLI hides.
 *
 * Mounted at `/api/secrets` from src/app.js.
 *
 * The legacy app recorded a discovery against a username the CALLER
 * supplied. Here the account is the session, and the secret's name is
 * checked against SECRET_NAMES before anything is written: the name is
 * interpolated into a MongoDB update path, so an unchecked name would let
 * a caller write arbitrary keys into their own document.
 */

const router = Router()

// ── GET /api/secrets ─────────────────────────────────────────────────────────
// Which secrets the caller has found.
router.get('/', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('discoveredSecrets')
    if (!user) {
      return res.status(401).json({ error: 'Not signed in' })
    }
    return res.status(200).json({
      discoveredSecrets: Object.fromEntries(user.discoveredSecrets),
    })
  } catch (err) {
    return next(err)
  }
})

// ── POST /api/secrets ────────────────────────────────────────────────────────
// Records a discovery.
//
// The update is ATOMIC and CONDITIONAL: the filter requires the secret to
// not already be recorded, and the update sets it and bumps the counter in
// one operation. Two concurrent requests for the same secret cannot both
// win, so the counter cannot drift ahead of the map. The legacy app read
// the document, decided in JavaScript, and wrote it back — two racing
// requests could both count the same discovery.
//
// The response says whether this call was the one that recorded it, which
// is what lets the CLI announce "you found a secret!" exactly once.
router.post('/', authenticate, secretNameValidator, validate, async (req, res, next) => {
  try {
    const { name } = req.body

    const user = await User.findOneAndUpdate(
      { _id: req.user.id, [`discoveredSecrets.${name}`]: { $ne: true } },
      {
        $set: { [`discoveredSecrets.${name}`]: true },
        $inc: { 'stats.secretsFound': 1 },
      },
      { new: true },
    ).select('stats discoveredSecrets')

    if (!user) {
      // Either the account is gone, or the secret was already recorded.
      // The second case is by far the more likely, and it is not an
      // error — it is the answer.
      const existing = await User.findById(req.user.id).select('stats discoveredSecrets')
      if (!existing) {
        return res.status(401).json({ error: 'Not signed in' })
      }
      return res.status(200).json({
        alreadyDiscovered: true,
        discoveredSecrets: Object.fromEntries(existing.discoveredSecrets),
        stats: existing.stats.toObject(),
      })
    }

    return res.status(200).json({
      alreadyDiscovered: false,
      discoveredSecrets: Object.fromEntries(user.discoveredSecrets),
      stats: user.stats.toObject(),
    })
  } catch (err) {
    return next(err)
  }
})

export default router
