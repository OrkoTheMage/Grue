import { useCallback, useState } from 'react'

/**
 * landing/src/hooks/useCommandHistory.js
 *
 * The command history, and the ↑/↓ keys that walk it.
 *
 * The legacy app kept a flat list of typed commands and an index into it.
 * `previous` moves the index back and returns the command at that
 * position; `next` moves it forward, and past the end returns an empty
 * string — which clears the input, exactly as the legacy app did.
 *
 * The history is a list of the commands as TYPED, so `d6` and `d20` are
 * both remembered separately.
 */
export function useCommandHistory() {
  const [history, setHistory] = useState([])
  const [index, setIndex] = useState(-1)

  /** Record a command. */
  const push = useCallback((command) => {
    const trimmed = command.trim()
    if (!trimmed) return
    setHistory((prev) => {
      const next = [...prev, trimmed]
      setIndex(next.length)
      return next
    })
  }, [])

  /** The command before the current position, or null at the top. */
  const previous = useCallback(() => {
    if (history.length === 0) return null

    setIndex((current) => {
      const next = current <= 0 ? 0 : current - 1
      return next
    })

    // The value is read from the CURRENT index, which the state update
    // above has already resolved — reading it here rather than inside the
    // updater keeps the updater pure.
    const next = index <= 0 ? 0 : index - 1
    return history[next] ?? null
  }, [history, index])

  /** The command after the current position, or null past the end. */
  const next = useCallback(() => {
    if (history.length === 0) return null

    const next = index + 1
    if (next >= history.length) return null
    setIndex(next)
    return history[next] ?? null
  }, [history, index])

  return { history, index, push, previous, next }
}

export default useCommandHistory
