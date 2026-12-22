import { TONES } from '../tones.js'
import { listEntries, catEntries, resolveDirectory } from '../directory.js'
import { projects } from '../../data/projects.js'
import { games } from '../../data/games.js'
import { SITE_ROOT } from '../../data/filesystem.js'
import { contact } from '../../data/contact.js'

/**
 * landing/src/utils/commands/filesystem.js
 *
 * The commands about the virtual filesystem — `ls`, `cd`, `pwd`, `cat`,
 * `open`.
 *
 * The behaviour is the legacy app's, unchanged.
 */

/** `ls` — list the current directory. */
export const lsCommand = ({ currentDir, display }) => {
  for (const entry of listEntries(currentDir)) display(entry)
}

/**
 * `cd` — move into a directory.
 *
 * `resolveDirectory` answers where the move lands and what to say about
 * it; this handler applies the answer.
 */
export const cdCommand = ({ args, currentDir, setCurrentDir, display }) => {
  const result = resolveDirectory(args, currentDir)
  if (result.currentDir !== currentDir) setCurrentDir(result.currentDir)
  for (const entry of result.entries) display(entry)
}

/** `pwd` — the current path. */
export const pwdCommand = ({ currentDir, user, display }) => {
  const home = user ? `/home/${user.name}` : '/home/guest'
  display({
    text: currentDir === '/' ? home : `${home}${currentDir}`,
    tone: TONES.default,
  })
}

/** `cat` — read a file. */
export const catCommand = ({ args, currentDir, display }) => {
  if (args.length === 0) {
    display({ text: 'Usage: cat <filename>', tone: TONES.default })
    return
  }

  for (const entry of catEntries(args[0], currentDir)) display(entry)
}

/**
 * `open` — open a project, a game, or a link.
 *
 * The legacy app opened the target in a NEW TAB with `window.open`. It
 * built the URL from `NEXT_PUBLIC_API_URL`, which pointed at the site's own
 * origin — so the URLs it opened were same-origin paths.
 *
 * The rebuild builds them the same way, from a RELATIVE root
 * (`SITE_ROOT`). That is what makes the command work unchanged whether the
 * site is served from `grue.vercel.app` or from `grue.sh`: there is no
 * hostname baked in, and no environment variable to keep in step with the
 * domain.
 *
 * `open` is context-sensitive — it only opens things that live in the
 * directory you are standing in, exactly as the legacy app did.
 */
export const openCommand = ({ args, currentDir, display, open }) => {
  if (!args[0]) {
    display({ text: 'Usage: open <name>', tone: TONES.default })
    return
  }

  const target = args[0].toLowerCase()
  const normalized = target.replace(/-/g, '')

  /** Find an item in a collection by its slug, ignoring hyphens. */
  const findBySlug = (collection) =>
    Object.values(collection).find((item) => item.slug.replace(/-/g, '') === normalized)

  if (currentDir === '/projects') {
    const project = findBySlug(projects)
    if (project) {
      open(`${SITE_ROOT}/${project.slug}`)
      return
    }
    display({ text: `No project found with the name "${args[0]}".`, tone: TONES.default })
    display({
      text: 'Available projects: js-presenter, cli-presenter, orkos-todo-tool, cli-system-fetch',
      tone: TONES.default,
    })
    return
  }

  if (currentDir === '/games') {
    const game = findBySlug(games)
    if (game) {
      open(`${SITE_ROOT}/${game.slug}`)
      return
    }
    display({ text: `No game found with the name "${args[0]}".`, tone: TONES.default })
    display({ text: 'Available games: in-between, sigil, venture', tone: TONES.default })
    return
  }

  if (currentDir === '/contact') {
    if (normalized === 'github') {
      open(contact.githubUrl)
      return
    }
    if (normalized === 'resume') {
      open(`${SITE_ROOT}/resume`)
      return
    }
    if (normalized === 'contactinfo.md') {
      display({
        text: "Use 'cat contactinfo.md' to read contact info directly in the terminal.",
        tone: TONES.default,
      })
      return
    }
    display({ text: `No file found with the name "${args[0]}".`, tone: TONES.default })
    display({ text: 'Available files: resume, github, contactinfo.md', tone: TONES.default })
    return
  }

  display({
    text: 'Navigate to /projects, /games, or /contact to use \'open\'.',
    tone: TONES.default,
  })
  display({ text: 'Usage: cd projects  |  cd games  |  cd contact', tone: TONES.default })
}

export default { lsCommand, cdCommand, pwdCommand, catCommand, openCommand }
