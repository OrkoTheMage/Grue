import { TONES } from '../tones.js'
import { RULE } from './system.js'

/**
 * landing/src/utils/commands/secrets.js
 *
 * The fourteen secrets.
 *
 * Each command prints the legacy app's words and then tells the context
 * that a secret has been discovered. The DISCOVERY is the context's job,
 * not the command's: `ctx.secrets.discover(name)` records it against the
 * signed-in account and announces it — and only announces it the first
 * time, which is what the legacy app did.
 *
 * The command does not know whether the visitor is signed in. The
 * discovery does, and it quietly does nothing when there is no account —
 * the same as the legacy app, which only recorded a secret for a signed-in
 * visitor and showed the message only on a first discovery.
 */

/** The direction commands — `e`, `n`, `s`, `w` and their long forms. */
export const directionCommand = ({ display, secrets }) => {
  display({ text: 'You cannot go anywhere.', tone: TONES.default })
  display({ text: '..You are stuck in the darkness.', tone: TONES.default })
  secrets.discover('direction')
}

/** `examine` — look around. */
export const examineCommand = ({ display, secrets }) => {
  display({ text: 'You examine your surroundings carefully...', tone: TONES.default })
  display({ text: 'You see a faint cursor blinking in the darkness.', tone: TONES.default })
  display({ text: 'There might be a grue nearby.', tone: TONES.default })
  secrets.discover('examine')
}

/** `inventory` — what you are carrying. */
export const inventoryCommand = ({ display, secrets }) => {
  display({ text: 'Inventory:', tone: TONES.accent })
  display({ text: RULE, tone: TONES.default })
  display({ text: '- A terminal window', tone: TONES.default })
  display({ text: '- Some unfinished code', tone: TONES.default })
  display({ text: '- A vague sense of purpose', tone: TONES.default })
  secrets.discover('inventory')
}

/** `sudo` — ask for more power than you have. */
export const sudoCommand = ({ display, secrets }) => {
  display({ text: "Nice try, but you're not the superuser here!", tone: TONES.default })
  secrets.discover('sudo')
}

/** `wait` — let the moment pass. */
export const waitCommand = ({ display, secrets }) => {
  display({ text: 'Time passes... The cursor continues to blink.', tone: TONES.default })
  secrets.discover('wait')
}

/** `xyzzy` — the magic word. */
export const xyzzyCommand = ({ display, secrets }) => {
  display({ text: 'You speak the magic words, but nothing happens…', tone: TONES.default })
  secrets.discover('xyzzy')
}

/** `light` — strike a match. */
export const lightCommand = ({ display, secrets }) => {
  display({
    text: 'You strike a match, and for a brief moment, the darkness recedes.',
    tone: TONES.default,
  })
  display({
    text: 'A pair of glowing eyes stare at you from the abyss... and then vanish.',
    tone: TONES.default,
  })
  secrets.discover('light')
}

/** `man` — look for the manual. */
export const manCommand = ({ args, display, secrets }) => {
  if (args.length === 0) {
    display({ text: 'What manual page do you want?', tone: TONES.default })
    return
  }

  display({ text: 'GRUE MANUAL SYSTEM', tone: TONES.accent })
  display({ text: RULE, tone: TONES.default })
  display({ text: `No manual entry for ${args[0]}`, tone: TONES.default })
  display({ text: '(The grue has eaten all the documentation)', tone: TONES.default })
  secrets.discover('man')
}

/** `rm` — try to delete something. */
export const rmCommand = ({ args, display, secrets }) => {
  if (args.length === 0) {
    display({ text: 'Usage: rm <filename>', tone: TONES.default })
    return
  }

  display({ text: `Attempting to delete ${args[0]}...`, tone: TONES.default })
  display({
    text: 'Permission denied: the grue have disabled file deletion.',
    tone: TONES.danger,
  })
  secrets.discover('rm')
}

/** `touch` — try to create a file. */
export const touchCommand = ({ args, display, secrets }) => {
  if (args.length === 0) {
    display({ text: 'Usage: touch <filename>', tone: TONES.default })
    return
  }

  display({ text: `Attempting to create ${args[0]}...`, tone: TONES.default })
  display({
    text: 'Permission denied: the grue have disabled file creation.',
    tone: TONES.danger,
  })
  secrets.discover('touch')
}

/** `mkdir` — try to create a directory. */
export const mkdirCommand = ({ args, display, secrets }) => {
  if (args.length === 0) {
    display({ text: 'Usage: mkdir <dirname>', tone: TONES.default })
    return
  }

  display({ text: `Attempting to create ${args[0]}...`, tone: TONES.default })
  display({
    text: 'Permission denied: the grue have disabled directory creation.',
    tone: TONES.danger,
  })
  secrets.discover('mkdir')
}

/** `cp` — try to copy or move something. */
export const cpCommand = ({ args, display, secrets }) => {
  if (args.length === 0) {
    display({ text: 'Usage: cp/mv <source> <destination>', tone: TONES.default })
    return
  }

  display({ text: 'Attempting to copy/move files...', tone: TONES.default })
  display({
    text: 'Permission denied: the grue have disabled file copying/moving.',
    tone: TONES.danger,
  })
  secrets.discover('cp')
}

export default {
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
}
