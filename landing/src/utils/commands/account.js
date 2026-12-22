import { TONES } from '../tones.js'
import { RULE } from './system.js'

/**
 * landing/src/utils/commands/account.js
 *
 * The commands about the visitor's account — `login`, `register`,
 * `logout`, `stats`, `whoami`, `whoareyou`.
 *
 * The legacy app's behaviour, unchanged:
 *
 *   - `login` and `register` start a MULTI-STAGE prompt (username, then
 *     password, then — for a registration — the password again). Passing a
 *     username on the command line skips the first stage.
 *   - Signing in while already signed in is refused, with a hint to log
 *     out first.
 *   - `stats` shows the counters, and only to a signed-in visitor.
 */

/** `login` — begin the sign-in prompt. */
export const loginCommand = ({ args, user, display, auth }) => {
  if (user) {
    display({
      text: `Already logged in as "${user.name}". Use 'logout' first.`,
      tone: TONES.default,
    })
    return
  }

  auth.start('login', args[0])
}

/** `register` — begin the registration prompt. */
export const registerCommand = ({ args, user, display, auth }) => {
  if (user) {
    display({
      text: `Already logged in as "${user.name}". Please logout first.`,
      tone: TONES.default,
    })
    return
  }

  auth.start('register', args[0])
}

/** `logout` — end the session. */
export const logoutCommand = ({ user, display, auth }) => {
  if (!user) {
    display({ text: 'You are not currently logged in.', tone: TONES.default })
    return
  }

  auth.signOut()
  display({ text: 'You have been logged out.', tone: TONES.default })
}

/**
 * `stats` — the visitor's counters.
 *
 * The legacy app showed an animated "Retrieving your stats..." line while
 * the request was in flight, then replaced it with the numbers. The
 * animation is kept — `ctx.withDots` is the same 500ms-per-dot behaviour.
 */
export const statsCommand = ({ user, display, withDots, stats }) => {
  if (!user) {
    display({ text: 'You must be logged in to view your stats.', tone: TONES.default })
    return
  }

  withDots('Retrieving your stats', 4, async () => {
    const data = await stats.fetch()
    if (!data) return

    display({ text: 'Your Statistics:', tone: TONES.accent })
    display({ text: RULE, tone: TONES.default })
    display({ text: `Dice Rolled: ${data.stats.diceRolled || 0}`, tone: TONES.default })
    display({ text: `Magic 8-Ball Used: ${data.stats.magic8ballUsed || 0}`, tone: TONES.default })
    display({ text: `Coins Flipped: ${data.stats.coinsFlipped || 0}`, tone: TONES.default })
    display({ text: `Games Played: ${data.stats.gamesPlayed || 0}`, tone: TONES.default })
    display({ text: `Secrets Found: ${data.stats.secretsFound || 0}`, tone: TONES.default })
  })
}

/** `whoami` — who is signed in. */
export const whoamiCommand = ({ user, display }) => {
  display({
    text: user
      ? `You are logged in as "${user.name}".`
      : "You are not currently logged in. Maybe you're a grue too...",
    tone: TONES.default,
  })
}

/** `whoareyou` — what the grue is. */
export const whoareyouCommand = ({ display }) => {
  display({
    text: 'A grue. A sinister, lurking presence in the dark places of the earth.',
    tone: TONES.default,
  })
  display({ text: 'My favorite diet is adventurers,', tone: TONES.default })
  display({
    text: 'My insatiable appetite is tempered by my fear of light.',
    tone: TONES.default,
  })
}

export default {
  loginCommand,
  registerCommand,
  logoutCommand,
  statsCommand,
  whoamiCommand,
  whoareyouCommand,
}
