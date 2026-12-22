import { TONES } from '../tones.js'
import { helpCommands, helpMoreCommands, COMMAND_COLUMN_WIDTH } from '../../data/help.js'
import { APP_VERSION } from '../../data/version.js'

/**
 * landing/src/utils/commands/system.js
 *
 * The commands about the terminal itself.
 *
 * Every handler takes the command CONTEXT and returns nothing — it writes
 * to the log through `ctx.display`. The context is described in
 * `utils/commands/index.js`.
 *
 * The output is the legacy app's, unchanged — the same words, the same
 * colours, the same order.
 */

/** The separator the legacy app printed under a heading. */
export const RULE = '-------------------------------------------------'

/** `clear` — empty the terminal. */
export const clearCommand = ({ clear }) => {
  clear()
}

/** `echo` — print the rest of the line. */
export const echoCommand = ({ args, display }) => {
  display({ text: args.length === 0 ? '' : args.join(' '), tone: TONES.default })
}

/**
 * `help` — the command list.
 *
 * The legacy app printed each command as a blue name, a dim separator and
 * a white description. The same three runs, one entry per line.
 */
export const helpCommand = ({ display }) => {
  display({ text: 'Available Commands:', tone: TONES.accent })
  display({ text: RULE, tone: TONES.default })

  for (const { cmd, desc } of helpCommands) {
    display({
      segments: [
        { text: cmd.padEnd(COMMAND_COLUMN_WIDTH), tone: TONES.accent },
        { text: '  ', tone: TONES.muted },
        { text: desc, tone: TONES.default },
      ],
    })
  }
}

/** `helpmore` — the second command list. */
export const helpMoreCommand = ({ display, secrets }) => {
  display({ text: 'More Commands:', tone: TONES.accent })
  display({ text: RULE, tone: TONES.default })

  for (const { cmd, desc } of helpMoreCommands) {
    display({
      segments: [
        { text: cmd.padEnd(COMMAND_COLUMN_WIDTH), tone: TONES.accent },
        { text: '  ', tone: TONES.muted },
        { text: desc, tone: TONES.default },
      ],
    })
  }

  // `helpmore` is one of the fourteen secrets.
  secrets.discover('help')
}

/** `reboot` — restart the terminal. */
export const rebootCommand = ({ reload }) => {
  reload()
}

/** `time` — the current date and time. */
export const timeCommand = ({ display }) => {
  const now = new Date()
  display({
    text: `${now.toLocaleTimeString()} - ${now.toLocaleDateString()}`,
    tone: TONES.default,
  })
}

/**
 * `version` — the terminal's version.
 *
 * The version comes from ONE place: the root `package.json`, injected at
 * build time by Vite's `define` (see `landing/vite.config.js`). The legacy
 * app had it in two places — the package.json and a hardcoded string in
 * the CLI — and they drifted.
 */
export const versionCommand = ({ display }) => {
  display({ text: `Grue.sh v${APP_VERSION}`, tone: TONES.default })
}

/**
 * `ps` — the process list.
 *
 * Two fictional processes, and the uptime the terminal has been running.
 */
export const psCommand = ({ display, uptime }) => {
  display({ text: 'PID   TTY    TIME    CMD', tone: TONES.accent })
  display({ text: '----------------------------', tone: TONES.default })

  const ms = uptime()
  const seconds = Math.floor(ms / 1000)
  const hours = String(Math.floor(seconds / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')
  const remaining = String(seconds % 60).padStart(2, '0')
  const formatted = `${hours}:${minutes}:${remaining}`

  display({ text: `1337 pts/0 ${formatted} grue.sh`, tone: TONES.default })
  display({ text: `1338 pts/1 ${formatted} notAVirus.exe`, tone: TONES.default })
}

/**
 * `kill` — terminate a process.
 *
 * Killing 1337 is the grue eating you. The legacy app printed the lines
 * one at a time and then reloaded the terminal two seconds later; the
 * reload is kept.
 */
export const killCommand = ({ args, display, reload }) => {
  if (args.length === 0) {
    display({ text: 'Usage: kill <PID>', tone: TONES.default })
    return
  }

  if (args[0] === '1337') {
    display({ text: 'You cannot kill the grue.', tone: TONES.danger })
    display({
      segments: [
        { text: 'The grue is ' },
        { text: 'eternal', tone: TONES.danger },
      ],
    })
    display({
      segments: [
        { text: 'the grue is ' },
        { text: 'infinite', tone: TONES.danger },
      ],
    })
    display({ text: 'the grue is...', tone: TONES.default })
    display({ text: 'hungry', tone: TONES.danger })
    display({ text: 'You are eaten by the grue.', tone: TONES.default })
    setTimeout(reload, 2000)
    return
  }

  if (args[0] === '1338') {
    display({
      text: "You cannot kill the virus. This is not a bug, it's a feature.",
      tone: TONES.danger,
    })
    return
  }

  display({ text: `No process found with PID ${args[0]}`, tone: TONES.default })
}

/**
 * `df` — the disk.
 *
 * The grue has no access to your system data. `df` is one of the fourteen
 * secrets.
 */
export const dfCommand = ({ display, secrets }) => {
  display({ text: 'Accessing system data...', tone: TONES.default })
  display({
    text: 'Access denied: the grue does not have access to your system data.',
    tone: TONES.danger,
  })
  display({ text: '...for now.', tone: TONES.default })
  secrets.discover('df')
}

export default {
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
}
