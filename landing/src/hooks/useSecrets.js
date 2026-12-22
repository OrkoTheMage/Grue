import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { TONES } from '../utils/tones.js'

/**
 * landing/src/hooks/useSecrets.js
 *
 * The secrets the visitor has found.
 *
 * Two halves:
 *
 *   - `sync` loads the account's secrets from the server. It runs when the
 *     visitor signs in, which is how a secret found on another device (or
 *     in an earlier session) stops being announced again.
 *   - `discover` records a discovery and announces it.
 *
 * The announcement is the point. The legacy app showed "You found a
 * secret!" the first time a secret was found, and stayed quiet about it
 * afterwards. The rule that decides which is which is LOCAL state: the
 * visitor's own map of what they have already found.
 *
 * One improvement over the legacy app: when the server says a secret was
 * ALREADY recorded — found on another device, say — the local map is
 * updated even though nothing is announced. The legacy app left the local
 * map untouched, so the visitor's next visit to the same command re-posted
 * it every time.
 */
export function useSecrets({ user, display }) {
  const [found, setFound] = useState({})

  // The map is read inside `discover`, which is a callback that would
  // otherwise have to re-create itself on every change. A ref keeps the
  // read current without that.
  const foundRef = useRef(found)

  useEffect(() => {
    foundRef.current = found
  }, [found])

  /** Load the account's secrets from the server. */
  const sync = useCallback(async () => {
    if (!user) return
    try {
      const data = await api.get('/secrets')
      setFound((prev) => ({ ...prev, ...data.discoveredSecrets }))
    } catch {
      // A failed sync means the announcement might repeat. That is
      // survivable; a broken terminal is not.
    }
  }, [user])

  useEffect(() => {
    if (user) sync()
  }, [user, sync])

  /**
   * Record a discovery.
   *
   * Returns true when this call was the one that recorded it.
   */
  const discover = useCallback(
    async (name) => {
      if (!user) return false
      if (foundRef.current[name]) return false

      let alreadyDiscovered = false
      try {
        const data = await api.post('/secrets', { name })
        alreadyDiscovered = Boolean(data.alreadyDiscovered)
      } catch {
        // The server refused the secret — it does not know that name, or
        // the request failed. Either way there is nothing to announce.
        return false
      }

      setFound((prev) => ({ ...prev, [name]: true }))

      if (alreadyDiscovered) return false

      display({
        text:
          name === 'help'
            ? 'You found a secret! - Try finding more!'
            : 'You found a secret!',
        tone: TONES.warning,
      })
      return true
    },
    [user, display],
  )

  return { found, sync, discover }
}

export default useSecrets
