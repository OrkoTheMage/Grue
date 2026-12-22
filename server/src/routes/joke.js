import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

/**
 * server/src/routes/joke.js
 *
 * The joke the CLI's `joke` command prints.
 *
 * The legacy app fetched from `official-joke-api.appspot.com` DIRECTLY
 * FROM THE BROWSER. That broke the "no direct `fetch` outside `api.js`"
 * rule, and it handed the visitor's IP address to a third party every
 * time they typed the command.
 *
 * Proxying it through the API fixes both: the request goes through
 * `api.js`, and the visitor's address stays with the server.
 *
 * Mounted at `/api/joke` from src/app.js.
 */

const router = Router()

// The upstream. A third-party service that can be slow, or down.
const JOKE_API = 'https://official-joke-api.appspot.com/random_joke'

// How long to wait for it before giving up. The CLI is waiting on this
// synchronously, so an upstream that hangs must not hang the terminal.
const UPSTREAM_TIMEOUT_MS = 5000

// The limiter. This route costs us a request to a third party, so it is
// worth protecting even though it returns nothing sensitive.
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many jokes. Try again in a minute.' },
})

router.get('/', limiter, async (req, res) => {
  try {
    const response = await fetch(JOKE_API, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`the joke service answered ${response.status}`)
    }

    const data = await response.json()

    if (!data?.setup || !data?.punchline) {
      throw new Error('the joke service answered with something unexpected')
    }

    res.status(200).json({ setup: data.setup, punchline: data.punchline })
  } catch (err) {
    console.error('[grue-api] joke fetch failed:', err.message)
    res.status(502).json({ error: 'Could not fetch a joke' })
  }
})

export default router
