/**
 * landing/src/data/help.js
 *
 * The two help screens.
 *
 * The legacy app's `displayHelp` and `displayHelpMore` built these lists
 * inline. They are COPY — the content of a screen, not behaviour — so they
 * live in `data/` and the command handlers read them from here.
 *
 * The column width is the alignment the legacy app used: the command name
 * padded to 16 characters, then two spaces, then the description.
 */

export const COMMAND_COLUMN_WIDTH = 16

/** The help screen — the commands a visitor is most likely to want. */
export const helpCommands = Object.freeze([
  { cmd: 'register', desc: 'Register a new account (interactive prompts)' },
  { cmd: 'login', desc: 'Log in to an existing account (interactive prompts)' },
  { cmd: 'logout', desc: 'Log out of the current account' },
  { cmd: 'stats', desc: 'View your activity statistics' },
  { cmd: 'ls', desc: 'List files in the current directory' },
  { cmd: 'cd', desc: '<directory> Navigate into a directory' },
  { cmd: 'pwd', desc: 'Display the current directory path' },
  { cmd: 'cat', desc: '<filename>  Display the contents of a file' },
  { cmd: 'open', desc: '<name>      Open a project, game, or link' },
  { cmd: 'echo', desc: '<text>      Print text to the terminal' },
  { cmd: 'clear', desc: 'Clear the terminal' },
  { cmd: 'reboot', desc: 'Restart the terminal' },
  { cmd: 'helpmore', desc: 'Show more commands' },
  { cmd: 'help', desc: 'Show this message' },
])

/** The second help screen — the commands that are more of a curiosity. */
export const helpMoreCommands = Object.freeze([
  { cmd: 'hello', desc: 'Greet me!' },
  { cmd: 'whoami', desc: 'Display the current user' },
  { cmd: 'whoareyou', desc: 'Learn more about me' },
  { cmd: 'version', desc: 'Display the terminal version' },
  { cmd: 'ps', desc: 'List all running processes' },
  { cmd: 'kill', desc: '<pid>     Terminate a process' },
  { cmd: 'time', desc: 'Display the current date/time' },
  { cmd: 'magic8ball', desc: 'Ask the magic 8-ball a question' },
  { cmd: 'coinflip', desc: 'Flip a coin' },
  { cmd: 'd4', desc: 'Roll a 4-sided die' },
  { cmd: 'd6', desc: 'Roll a 6-sided die' },
  { cmd: 'd8', desc: 'Roll an 8-sided die' },
  { cmd: 'd10', desc: 'Roll a 10-sided die' },
  { cmd: 'd12', desc: 'Roll a 12-sided die' },
  { cmd: 'd20', desc: 'Roll a 20-sided die' },
  { cmd: 'joke', desc: 'Tell a joke' },
  { cmd: 'passwordgen', desc: 'Generate a password' },
  { cmd: '...', desc: 'and more to discover!' },
])

export default { COMMAND_COLUMN_WIDTH, helpCommands, helpMoreCommands }
