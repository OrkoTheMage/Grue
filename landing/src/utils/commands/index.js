import {
  clearCommand,
  echoCommand,
  helpCommand,
  helpMoreCommand,
  rebootCommand,
  timeCommand,
  versionCommand,
  psCommand,
  killCommand,
  dfCommand,
} from './system.js'
import {
  lsCommand,
  cdCommand,
  pwdCommand,
  catCommand,
  openCommand,
} from './filesystem.js'
import {
  loginCommand,
  registerCommand,
  logoutCommand,
  statsCommand,
  whoamiCommand,
  whoareyouCommand,
} from './account.js'
import {
  coinflipCommand,
  diceCommand,
  greetingCommand,
  jokeCommand,
  magic8ballCommand,
  passwordgenCommand,
} from './fun.js'
import {
  directionCommand,
  examineCommand,
  inventoryCommand,
  sudoCommand,
  waitCommand,
  xyzzyCommand,
  lightCommand,
  manCommand,
  rmCommand,
  touchCommand,
  mkdirCommand,
  cpCommand,
} from './secrets.js'

/**
 * landing/src/utils/commands/index.js
 *
 * The command registry — the CLI's table of contents.
 *
 * The legacy app had one 638-line `switch` inside a React component. Every
 * command was a branch, and the component held the state for all of them.
 *
 * The rebuild makes each command a function in its own file and puts them
 * in a registry here. Three things fall out of that:
 *
 *   - The handlers are PURE. They take a context and write to the log
 *     through it. They do not import React, they do not render JSX, and
 *     they can be called from a test or a smoke without a DOM.
 *   - The set of commands is DATA. The smoke can walk the registry and
 *     assert that every command the legacy app had is still here — which
 *     is exactly the parity contract, made checkable.
 *   - The aliases are a TABLE rather than a pile of `case` labels.
 *
 * ── The context ─────────────────────────────────────────────────────────────
 *
 * Every handler receives one object:
 *
 *   command        the token as typed — `d6`, `ls`, `help`. The dice
 *                  command reads its own size from it.
 *   args           the words after the command.
 *   raw            the whole input line.
 *   display(entry) write a log entry: `{ text, tone }`, `{ segments }`,
 *                  or `{ text, tone, href }`.
 *   clear()        empty the log.
 *   currentDir     where the visitor is standing.
 *   setCurrentDir(dir)
 *   user           `{ name }` or null.
 *   auth           `{ start(type, username), signOut() }` — the account
 *                  flow's entry points.
 *   stats          `{ fetch(), bump(statKey) }`.
 *   secrets        `{ found, discover(name) }`.
 *   withDots(message, count, callback) — the transient "working..." line.
 *   open(url)      open a URL in a new tab.
 *   reload()       restart the terminal.
 *   uptime()       milliseconds since the terminal started.
 *   api            the `api.js` wrapper.
 */

/** Every command, by its canonical name. */
export const commands = Object.freeze({
  // Account
  login: loginCommand,
  logout: logoutCommand,
  register: registerCommand,
  stats: statsCommand,
  whoami: whoamiCommand,
  whoareyou: whoareyouCommand,

  // The terminal itself
  clear: clearCommand,
  echo: echoCommand,
  help: helpCommand,
  helpmore: helpMoreCommand,
  reboot: rebootCommand,
  time: timeCommand,
  version: versionCommand,
  ps: psCommand,
  kill: killCommand,
  df: dfCommand,

  // The virtual filesystem
  ls: lsCommand,
  cd: cdCommand,
  pwd: pwdCommand,
  cat: catCommand,
  open: openCommand,

  // Curiosity
  coinflip: coinflipCommand,
  dice: diceCommand,
  hello: greetingCommand,
  joke: jokeCommand,
  magic8ball: magic8ballCommand,
  passwordgen: passwordgenCommand,

  // The fourteen secrets
  direction: directionCommand,
  examine: examineCommand,
  inventory: inventoryCommand,
  sudo: sudoCommand,
  wait: waitCommand,
  xyzzy: xyzzyCommand,
  light: lightCommand,
  man: manCommand,
  rm: rmCommand,
  touch: touchCommand,
  mkdir: mkdirCommand,
  cp: cpCommand,
})

/**
 * The aliases — every other spelling the legacy app accepted.
 *
 * All of them are here because the legacy app had them, not because they
 * are good ideas.
 */
export const aliases = Object.freeze({
  c: 'clear',

  refresh: 'reboot',
  reload: 'reboot',
  reset: 'reboot',
  restart: 'reboot',

  ver: 'version',
  v: 'version',
  '--v': 'version',
  '--version': 'version',

  du: 'df',
  top: 'df',

  mv: 'cp',

  hey: 'hello',
  hi: 'hello',

  who: 'whoami',
  whoru: 'whoareyou',

  e: 'direction',
  east: 'direction',
  n: 'direction',
  north: 'direction',
  s: 'direction',
  south: 'direction',
  w: 'direction',
  west: 'direction',

  look: 'examine',
  x: 'examine',

  i: 'inventory',
  chmod: 'sudo',
  z: 'wait',

  torch: 'light',
  match: 'light',
  lantern: 'light',
})

/** The dice commands. Their NAME is their size. */
export const DICE_PATTERN = /^d(4|6|8|10|12|20)$/

/**
 * Work out what a typed line means.
 *
 * Returns `null` for an empty line. Returns `{ name, command, args, raw }`
 * otherwise — `name` is the registry key, `command` is the token as typed
 * (which the dice command reads its size from).
 */
export const resolveCommand = (input) => {
  const raw = input.trim()
  if (!raw) return null

  const [token, ...args] = raw.split(/\s+/)
  const lowered = token.toLowerCase()

  if (DICE_PATTERN.test(lowered)) {
    return { name: 'dice', command: lowered, token, args, raw }
  }

  return {
    name: aliases[lowered] ?? lowered,
    command: lowered,
    token,
    args,
    raw,
  }
}

/** Every spelling the CLI accepts — the canonical names plus the aliases. */
export const allCommandNames = Object.freeze([
  ...Object.keys(commands),
  ...Object.keys(aliases),
  'd4',
  'd6',
  'd8',
  'd10',
  'd12',
  'd20',
])

export default { commands, aliases, resolveCommand, allCommandNames }
