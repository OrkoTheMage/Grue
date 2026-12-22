import { useEffect } from 'react'
import { ASCII_LOGO, startupMessages, startupTips } from '../data/startup.js'
import { TONES } from '../utils/tones.js'

/**
 * landing/src/hooks/useStartupMessage.js
 *
 * The startup sequence: three lines type out, then the ASCII logo fades
 * in, then the tips.
 *
 * The legacy app's timings are kept:
 *
 *   - 50ms per character, with a 300ms pause between lines
 *   - the logo fades in over 1.5s
 *   - the prompt becomes usable 300ms after the logo
 *
 * The legacy app typed into the log by INDEX — it kept a counter of how
 * many lines it had written and overwrote the current one. The rebuild
 * addresses each typed line by an ID instead, which does not depend on
 * knowing where in the log the line landed.
 *
 * On the StrictMode guard
 *   React 18's StrictMode mounts effects twice in development: it runs
 *   the effect, runs the cleanup, and runs the effect again. A `ran` ref
 *   that skips the second run is WRONG here — the cleanup cancels the
 *   timers the first run started, so the second run is the one that
 *   actually plays, and skipping it means the sequence never starts at
 *   all.
 *
 *   So there is no guard. The effect body is idempotent and the cleanup
 *   cancels whatever the run started. Under StrictMode the first run is
 *   cancelled and the second one plays; in production there is only one
 *   run. Either way exactly one sequence plays.
 */

/** Milliseconds per character. */
const TYPING_SPEED = 50

/** The pause between one line finishing and the next starting. */
const LINE_PAUSE = 300

export function useStartupMessage({ display, replaceById, onComplete }) {
  useEffect(() => {
    const timers = []
    let cancelled = false

    const later = (fn, delay) => {
      timers.push(setTimeout(fn, delay))
    }

    /**
     * Type one line out.
     *
     * The line is appended empty and then rewritten with progressively
     * more of its text.
     */
    const typeLine = (message, done) => {
      const id = `startup-${message}`
      display({ id, text: '', tone: TONES.default })

      let charIndex = 0

      const interval = setInterval(() => {
        if (cancelled) {
          clearInterval(interval)
          return
        }

        replaceById(id, { text: message.slice(0, charIndex + 1), tone: TONES.default })
        charIndex += 1

        if (charIndex === message.length) {
          clearInterval(interval)
          later(done, LINE_PAUSE)
        }
      }, TYPING_SPEED)
    }

    const typeNext = (index) => {
      if (cancelled) return

      if (index < startupMessages.length) {
        typeLine(startupMessages[index], () => typeNext(index + 1))
        return
      }

      // The logo, then the tips.
      display({ id: 'startup-logo', text: ASCII_LOGO, tone: TONES.default, ascii: true })

      for (const tip of startupTips) {
        display({ text: tip, tone: TONES.default })
      }

      later(() => {
        if (!cancelled) onComplete?.()
      }, 300)
    }

    typeNext(0)

    return () => {
      cancelled = true
      for (const timer of timers) {
        clearTimeout(timer)
        clearInterval(timer)
      }
    }
  }, [display, replaceById, onComplete])
}

export default useStartupMessage
