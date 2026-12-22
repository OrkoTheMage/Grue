import { fileSystem, navigableDirectories, fileContents } from '../data/filesystem.js'
import { contact } from '../data/contact.js'
import { TONES } from './tones.js'

/**
 * landing/src/utils/directory.js
 *
 * The virtual filesystem's logic — pure functions that answer questions
 * about it.
 *
 * Nothing here touches React. Each function returns LOG ENTRIES (the
 * structured shape `ui/LogLine.jsx` renders) or a plain answer, and the
 * command handlers put them on screen.
 *
 * The behaviour is the legacy app's, unchanged:
 *
 *   - `ls` lists the current directory's contents on one row, with the
 *     navigable directories in blue and the files in white.
 *   - `cd` moves into a navigable directory, refuses a file with a
 *     different message than it uses for a name that does not exist, and
 *     `cd ..` goes up one level.
 *   - `cat` prints a file's one-line description, and can be called with a
 *     name that does not match the directory listing exactly — the lookup
 *     ignores case and hyphens, so `cat JS-PRESENTER` finds
 *     `js-presenter`.
 */

/**
 * The comparison the filesystem uses for names: case-insensitive, and
 * hyphens are not significant.
 */
export const normalizeName = (name) => name.toLowerCase().replace(/-/g, '')

/**
 * Whether an item in the given directory is a directory `cd` can enter.
 */
export const isNavigable = (currentDir, item) => {
  const path = currentDir === '/' ? `/${item}` : `${currentDir}/${item}`
  return navigableDirectories.includes(path)
}

/**
 * The `ls` output for a directory — one row, with the navigable
 * directories in blue.
 */
export const listEntries = (currentDir) => {
  const items = fileSystem[currentDir]

  if (!items) {
    return [{ text: 'No files or directories found.', tone: TONES.default }]
  }

  return [
    {
      segments: items.flatMap((item, index) => [
        ...(index > 0 ? [{ text: '    ' }] : []),
        {
          text: item,
          tone: isNavigable(currentDir, item) ? TONES.accent : TONES.default,
        },
      ]),
    },
  ]
}

/**
 * The `cat` output for a file.
 *
 * `contactinfo.md` is special-cased: it prints a block of contact details
 * rather than a one-line description, and its GitHub line is a link.
 */
export const catEntries = (fileName, currentDir) => {
  const normalized = fileName.toLowerCase()

  if (normalized === 'contactinfo.md' && currentDir === '/contact') {
    return [
      { text: 'Contact Information:', tone: TONES.accent },
      { text: '-------------------------------------------------', tone: TONES.default },
      { text: '', tone: TONES.default },
      { text: 'Email:', tone: TONES.accent },
      { text: ` ${contact.email}`, tone: TONES.default },
      { text: 'GitHub:', tone: TONES.accent },
      {
        text: ` ${contact.githubUrl}`,
        tone: TONES.default,
        href: contact.githubUrl,
      },
      { text: 'Phone:', tone: TONES.accent },
      { text: ` ${contact.phone}`, tone: TONES.default },
    ]
  }

  const filePath = currentDir === '/' ? `/${fileName}` : `${currentDir}/${fileName}`

  if (fileContents[filePath]) {
    return [{ text: fileContents[filePath], tone: TONES.default }]
  }

  // The legacy app also matched a name against the directory listing, so
  // `cat JS-PRESENTER` in /projects found `js-presenter`.
  const listing = fileSystem[currentDir]
  if (listing) {
    const match = listing.find((item) => normalizeName(item) === normalizeName(fileName))
    if (match) {
      const matchedPath = currentDir === '/' ? `/${match}` : `${currentDir}/${match}`
      if (fileContents[matchedPath.toLowerCase()]) {
        return [{ text: fileContents[matchedPath.toLowerCase()], tone: TONES.default }]
      }
    }
  }

  if (listing?.some((item) => normalizeName(item) === normalizeName(fileName))) {
    return [
      { text: `${fileName} is a directory or has no readable content.`, tone: TONES.default },
    ]
  }

  return [{ text: `File '${fileName}' not found.`, tone: TONES.default }]
}

/**
 * Where `cd` would land, and what it has to say about it.
 *
 * Returns the new directory (or the current one, when the move is
 * refused) and the entries to print.
 */
export const resolveDirectory = (args, currentDir) => {
  const dir = args[0]

  if (!dir || dir === 'cd') {
    return { currentDir: '/', entries: [] }
  }

  if (dir === '..') {
    if (currentDir === '/') {
      return { currentDir, entries: [] }
    }
    const parentDir = currentDir.substring(0, currentDir.lastIndexOf('/')) || '/'
    return { currentDir: parentDir, entries: [] }
  }

  const newPath = currentDir === '/' ? `/${dir}` : `${currentDir}/${dir}`

  if (fileSystem[newPath]) {
    return { currentDir: newPath, entries: [] }
  }

  const listing = fileSystem[currentDir]
  const isKnownFile = listing?.some((item) => item.toLowerCase() === dir.toLowerCase())

  if (isKnownFile) {
    return {
      currentDir,
      entries: [
        {
          text: `'${dir}' is not a directory. Use 'open ${dir}' to open it.`,
          tone: TONES.default,
        },
      ],
    }
  }

  return {
    currentDir,
    entries: [{ text: `Directory '${dir}' not found.`, tone: TONES.default }],
  }
}

export default { normalizeName, isNavigable, listEntries, catEntries, resolveDirectory }
