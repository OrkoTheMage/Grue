import { TONES } from '../tones.js'
import { greetings, magic8BallResponses } from '../../data/lines.js'

/**
 * landing/src/utils/commands/fun.js
 *
 * The commands that are more of a curiosity — the dice, the coin, the
 * 8-ball, the joke, the password generator.
 *
 * The legacy app's behaviour, unchanged.
 */

/** `coinflip` — flip a coin. */
export const coinflipCommand = ({ display, stats }) => {
  const result = Math.random() < 0.5 ? 'Heads' : 'Tails'
  display({ text: `Flipping coin... It's ${result}!`, tone: TONES.default })
  stats.bump('coinsFlipped')
}

/**
 * `d4` … `d20` — roll a die.
 *
 * The die's size is the command's own name, so `d6` is a six-sided die.
 */
export const diceCommand = ({ command, display, stats }) => {
  const sides = parseInt(command.substring(1), 10)
  const roll = Math.floor(Math.random() * sides) + 1
  display({ text: `Rolling a ${command}... You got a ${roll}!`, tone: TONES.default })
  stats.bump('diceRolled')
}

/** `hello` — a greeting. */
export const greetingCommand = ({ display }) => {
  const greeting = greetings[Math.floor(Math.random() * greetings.length)]
  display({ text: greeting, tone: TONES.default })
}

/**
 * `joke` — a joke.
 *
 * The legacy app fetched from `official-joke-api.appspot.com` **directly
 * from the browser**, which broke the "no direct `fetch` outside `api.js`"
 * rule and handed the visitor's IP to a third party on every invocation.
 *
 * The rebuild proxies it through the API (`GET /api/joke`), so the request
 * goes through `api.js` and the visitor's address stays with the server.
 */
export const jokeCommand = async ({ display, api }) => {
  try {
    const data = await api.get('/joke')
    display({ text: `${data.setup} - ${data.punchline}`, tone: TONES.default })
  } catch {
    display({ text: 'Error fetching joke.', tone: TONES.default })
  }
}

/** `magic8ball` — ask the 8-ball. */
export const magic8ballCommand = ({ display, stats }) => {
  const response = magic8BallResponses[Math.floor(Math.random() * magic8BallResponses.length)]
  display({ text: response, tone: TONES.default })
  stats.bump('magic8ballUsed')
}

/**
 * `passwordgen` — a random password.
 *
 * The legacy app generated 33–126 ASCII characters (code points 33 to 126).
 * The default length was 12.
 */
export const passwordgenCommand = ({ args, display }) => {
  const length = args[0] ? parseInt(args[0], 10) : 12
  const password = Array.from(
    { length },
    () => String.fromCharCode(Math.floor(Math.random() * 93) + 33),
  ).join('')

  display({ text: `Generated password: ${password}`, tone: TONES.default })
  display({ text: 'Use it wisely!', tone: TONES.default })
}

export default {
  coinflipCommand,
  diceCommand,
  greetingCommand,
  jokeCommand,
  magic8ballCommand,
  passwordgenCommand,
}
