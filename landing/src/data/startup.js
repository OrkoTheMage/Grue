/**
 * landing/src/data/startup.js
 *
 * The startup sequence's content — the ASCII logo and the lines that type
 * out before it.
 *
 * Copy, not behaviour. The legacy app had these inline in
 * `utils/startupMsg.js`.
 */

export const ASCII_LOGO = `
  ▄██████▄     ▄████████ ███    █▄     ▄████████
  ███    ███   ███    ███ ███    ███   ███    ███
  ███    █▀    ███    ███ ███    ███   ███    █▀
 ▄███         ▄███▄▄▄▄██▀ ███    ███  ▄███▄▄▄
▀▀███ ████▄  ▀▀███▀▀▀▀▀   ███    ███ ▀▀███▀▀▀
  ███    ███ ▀███████████ ███    ███   ███    █▄
  ███    ███   ███    ███ ███    ███   ███    ███
  ████████▀    ███    ███ ████████▀    ██████████
               ███    ███
`

/** The three lines that type out before the logo. */
export const startupMessages = Object.freeze([
  'Welcome user,',
  'It is pitch black...',
  'You are likely to be eaten by a...',
])

/** The tips that appear under the logo. */
export const startupTips = Object.freeze([
  '-------------------------------------------------',
  "■ Use 'ls' to list files and directories.",
  "■ Use 'cd <directory>' to navigate into a directory.",
  "■ Use 'open <file>' to open projects and links.",
  '■ Register or log in to track your stats.',
  "■ Type 'help' for a full list of commands.",
])

export default { ASCII_LOGO, startupMessages, startupTips }
