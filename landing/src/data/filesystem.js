/**
 * landing/src/data/filesystem.js
 *
 * The CLI's virtual filesystem.
 *
 * It is a fiction: four directories, a handful of files, and a rule about
 * which directories `cd` will enter. The legacy app had this inline in
 * `utils/directoryUtils.js`; it is DATA here, because it is a table of
 * what exists, not behaviour.
 *
 * The file contents are the one-line descriptions `cat` prints. Each one
 * ends with the command that actually opens the thing — the legacy app's
 * little nudge toward the `open` command.
 */

export const fileSystem = Object.freeze({
  '/': ['games', 'projects', 'contact'],
  '/games': ['in-between', 'sigil', 'venture'],
  '/contact': ['resume', 'github', 'contactinfo.md'],
  '/projects': ['js-presenter', 'cli-presenter', 'orkos-todo-tool', 'cli-system-fetch'],
})

/**
 * The directories `cd` will actually enter.
 *
 * Everything else in the tree is a file — `cat` reads it, `open` opens it,
 * and `cd` refuses with "is not a directory".
 */
export const navigableDirectories = Object.freeze(['/', '/games', '/projects', '/contact'])

export const fileContents = Object.freeze({
  '/games/in-between':
    "A browser card game. Use 'open in-between' to view the game page.",
  '/games/sigil':
    "A text adventure set in the city of Sigil. Use 'open sigil' to view the game page.",
  '/games/venture':
    "A terminal-based RPG management game. Use 'open venture' to view the game page.",
  '/contact/resume': "My professional resume. Use 'open resume' to view it.",
  '/contact/github': "My GitHub profile. Use 'open github' to visit it.",
  '/projects/js-presenter':
    "A JavaScript-based presentation tool. Use 'open js-presenter' to view the project.",
  '/projects/cli-presenter':
    "A CLI-based presentation tool. Use 'open cli-presenter' to view the project.",
  '/projects/orkos-todo-tool':
    "A todo tool built by Orko. Use 'open orkos-todo-tool' to view the project.",
  '/projects/cli-system-fetch':
    "A custom neofetch-style CLI tool with ASCII art. Use 'open cli-system-fetch' to view the project.",
})

/**
 * The site's own address, printed by `open` and used to build the URLs the
 * CLI opens.
 *
 * It is a RELATIVE path, not an absolute URL. The CLI's `open` command
 * opens the item in a new tab on the site's own origin — which is what
 * makes it work unchanged whether the site is at `grue.vercel.app` or at
 * `grue.sh`, with no rebuild and no environment variable.
 */
export const SITE_ROOT = ''

export default { fileSystem, navigableDirectories, fileContents, SITE_ROOT }
