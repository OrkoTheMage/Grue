import { useCallback } from 'react'
import { commands, resolveCommand } from '../utils/commands/index.js'
import { TONES } from '../utils/tones.js'
import { api } from '../api.js'

/**
 * landing/src/hooks/useCommandLine.js
 *
 * The dispatcher — the piece that turns a typed line into a command.
 *
 * The order of business is the legacy app's:
 *
 *   1. If an account prompt is running, the line goes to IT. The prompt is
 *      not a command; it is the terminal asking for something.
 *   2. Echo the line, in green, with a `>` in front of it.
 *   3. Resolve the first word to a command.
 *   4. Run the command with the context.
 *
 * A line that is not a command is answered with the legacy app's exact
 * message, using the word AS TYPED — `FOO` is answered with "Command
 * 'FOO' not found.", not "Command 'foo' not found."
 */
export function useCommandLine({
  terminal,
  authFlow,
  auth,
  stats,
  secrets,
  currentDir,
  setCurrentDir,
  onCommand,
  startTime,
}) {
  const run = useCallback(
    async (input) => {
      // 1. The account prompt takes precedence over everything.
      if (authFlow.pending) {
        await authFlow.submit(input)
        return
      }

      const trimmed = input.trim()
      if (!trimmed) return

      // 2. Echo.
      terminal.display({ segments: [{ text: `> ${trimmed}`, tone: TONES.prompt }] })

      // 3. Resolve.
      const resolved = resolveCommand(trimmed)
      if (!resolved) return

      const handler = commands[resolved.name]
      if (!handler) {
        terminal.display({
          text: `Command '${resolved.token}' not found.`,
          tone: TONES.default,
        })
        return
      }

      // 4. Run.
      await handler({
        command: resolved.command,
        args: resolved.args,
        raw: resolved.raw,
        display: terminal.display,
        clear: terminal.clear,
        withDots: terminal.withDots,
        currentDir,
        setCurrentDir,
        user: auth.user,
        auth: {
          start: authFlow.start,
          signOut: auth.signOut,
        },
        stats,
        secrets,
        open: (url) => window.open(url, '_blank', 'noopener,noreferrer'),
        reload: () => window.location.reload(),
        uptime: () => Date.now() - startTime,
        api,
      })

      // The line is remembered AFTER the command runs, so a command that
      // throws still leaves the history intact.
      onCommand?.(trimmed)
    },
    [
      terminal,
      authFlow,
      auth,
      stats,
      secrets,
      currentDir,
      setCurrentDir,
      onCommand,
      startTime,
    ],
  )

  return { run }
}

export default useCommandLine
