import { useCallback } from 'react'
import { api } from '../api.js'

/**
 * landing/src/hooks/useStats.js
 *
 * The visitor's counters.
 *
 * `fetch` reads them; `bump` increments one. Both go through `api.js`, and
 * both are silent about failure — a counter that could not be recorded is
 * not something a visitor in a terminal needs to be told about, and the
 * legacy app swallowed those failures too.
 *
 * The counters are keyed by the account, not by a name the caller sends:
 * the server reads the session cookie and works out who the caller is.
 */
export function useStats({ user }) {
  /**
   * Read the counters.
   *
   * Returns `null` when the read fails, so the caller can simply not
   * print anything.
   */
  const fetch = useCallback(async () => {
    try {
      return await api.get('/stats')
    } catch {
      return null
    }
  }, [])

  /** Increment one counter. */
  const bump = useCallback(
    async (statKey) => {
      if (!user) return
      try {
        await api.post('/stats', { statKey })
      } catch {
        // A counter that could not be recorded is not worth interrupting
        // the terminal for.
      }
    },
    [user],
  )

  return { fetch, bump }
}

export default useStats
