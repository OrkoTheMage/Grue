import { useCallback, useRef, useState } from 'react'
import { TONES } from '../utils/tones.js'

/**
 * landing/src/hooks/useTerminal.js
 *
 * The terminal's log, its input, and the transient "working..." line.
 *
 * The log is an array of ENTRIES — `{ text, tone }`, `{ segments }`, or
 * `{ text, tone, href }` — not a tree of React elements. `ui/LogLine.jsx`
 * renders them. Keeping the log as data is what lets the smoke inspect
 * what the CLI printed.
 *
 * The transient line is the one piece of state that is not just appended:
 * `withDots` shows a line, animates it, and then REMOVES it — the same
 * thing the legacy app did, where "Retrieving your stats..." appeared, was
 * replaced by dots, and then vanished when the numbers arrived.
 */
export function useTerminal() {
  const [logs, setLogs] = useState([])
  const [input, setInput] = useState('')

  // Where the transient line lives in the log. A ref, not state: it is
  // bookkeeping, and re-rendering on every change would be wasteful.
  const transientIndex = useRef(-1)

  /** Append an entry. */
  const display = useCallback((entry) => {
    setLogs((prev) => [...prev, entry])
  }, [])

  /**
   * Replace the entry carrying a given id.
   *
   * The startup animation types a line out character by character, and
   * each character is a REPLACEMENT of the line before it. Addressing the
   * line by id is what makes that possible without knowing where in the
   * log it landed — and React state updaters run after the fact, so an
   * index cannot be captured at append time.
   */
  const replaceById = useCallback((id, entry) => {
    setLogs((prev) => {
      const next = [...prev]
      const index = next.findIndex((item) => item?.id === id)
      if (index >= 0) next[index] = { ...entry, id }
      return next
    })
  }, [])

  /** Empty the log. */
  const clear = useCallback(() => {
    transientIndex.current = -1
    setLogs([])
  }, [])

  /** Show the transient line. */
  const showTransient = useCallback((text) => {
    setLogs((prev) => {
      transientIndex.current = prev.length
      return [...prev, { text, tone: TONES.default }]
    })
  }, [])

  /** Replace the transient line's text. */
  const updateTransient = useCallback((text) => {
    setLogs((prev) => {
      const next = [...prev]
      const index = transientIndex.current
      if (index >= 0 && index < next.length) {
        next[index] = { text, tone: TONES.default }
      }
      return next
    })
  }, [])

  /** Remove the transient line. */
  const clearTransient = useCallback(() => {
    setLogs((prev) => {
      const next = [...prev]
      const index = transientIndex.current
      if (index >= 0 && index < next.length) next.splice(index, 1)
      transientIndex.current = -1
      return next
    })
  }, [])

  /**
   * Show a line that animates and then disappears, then run the callback.
   *
   * The legacy app's dots advanced every 500ms and ran for `count` dots.
   * The same timing is kept — it is the difference between "the terminal is
   * working" and "the terminal has hung".
   */
  const withDots = useCallback(
    (message, count, callback) => {
      let dots = 0

      showTransient(`${message}.`)

      const tick = () => {
        dots += 1
        if (dots < count) {
          updateTransient(`${message}${'.'.repeat(dots + 1)}`)
          setTimeout(tick, 500)
          return
        }
        clearTransient()
        callback()
      }

      setTimeout(tick, 500)
    },
    [showTransient, updateTransient, clearTransient],
  )

  return {
    logs,
    setLogs,
    input,
    setInput,
    display,
    replaceById,
    clear,
    withDots,
  }
}

export default useTerminal
