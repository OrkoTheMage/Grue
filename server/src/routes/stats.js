import { Router } from 'express'
import { User } from '../models/User.js'
import { authenticate } from '../middleware/auth.js'
import { statKeyValidator, validate } from '../utils/validation.js'

/**
 * server/src/routes/stats.js
 *
 * The stat counters — dice rolled, coins flipped, 8-balls used.
 *
 * Mounted at `/api/stats` from src/app.js.
 *
 * Every route here is authenticated. The legacy app keyed its stats on a
 * username the CALLER supplied, which meant anyone could read anyone's
 * counters by typing their name. The counters are now reached through the
 * session: the route never accepts an account name at all, so there is no
 * name in the request to be wrong about.
 *
 * `secretsFound` is also a counter, but it is incremented by the secrets
 * route rather than here — a secret is discovered, not spent.
 */

const router = Router()

// ── GET /api/stats ───────────────────────────────────────────────────────────
// The caller's counters, plus the secrets they have found.
//
// Both come from one document, so one query answers both. The client needs
// them together: the CLI's `stats` command shows the counters, and the
// secret-hunt state decides whether a command announces a discovery.
router.get('/', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('stats discoveredSecrets')
    if (!user) {
      return res.status(401).json({ error: 'Not signed in' })
    }
    return res.status(200).json({
      stats: user.stats.toObject(),
      discoveredSecrets: Object.fromEntries(user.discoveredSecrets),
    })
  } catch (err) {
    return next(err)
  }
})

// ── POST /api/stats ──────────────────────────────────────────────────────────
// Increments one counter.
//
// The counter's name arrives in the body and is checked against
// STAT_KEYS before anything is written — the key is interpolated into a
// MongoDB update path, so an unchecked name would let a caller write
// arbitrary fields into their own document.
router.post('/', authenticate, statKeyValidator, validate, async (req, res, next) => {
  try {
    const { statKey } = req.body
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $inc: { [`stats.${statKey}`]: 1 } },
      { new: true },
    ).select('stats')

    if (!user) {
      return res.status(401).json({ error: 'Not signed in' })
    }

    return res.status(200).json({ stats: user.stats.toObject() })
  } catch (err) {
    return next(err)
  }
})

export default router
