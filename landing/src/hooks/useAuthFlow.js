import { useCallback, useState } from 'react'

/**
 * landing/src/hooks/useAuthFlow.js
 *
 * The multi-stage account prompt.
 *
 * The legacy app's flow, unchanged:
 *
 *   login                 → Username → Password
 *   login <username>      → Password
 *   register              → Username → Password → Confirm password
 *   register <username>   → Password → Confirm password
 *
 * The state is one object describing where we are:
 *
 *   { type: 'login' | 'register',
 *     stage: 'username' | 'password' | 'confirm',
 *     username?: string,
 *     password?: string }
 *
 * `null` means no prompt is running — the terminal is in its normal state.
 *
 * A password mismatch sends the flow back to the password stage, keeping
 * the username. That is the legacy behaviour, and it is the right one: the
 * visitor has not typed the wrong NAME.
 *
 * An empty Enter cancels the prompt.
 */
export function useAuthFlow({ signIn, signUp, display }) {
  const [pending, setPending] = useState(null)

  /**
   * Begin the flow.
   *
   * `username` is optional — passing one skips the first stage, which is
   * what `login <username>` does.
   */
  const start = useCallback((type, username) => {
    setPending(
      username
        ? { type, stage: 'password', username }
        : { type, stage: 'username' },
    )
  }, [])

  /** Abandon the prompt. */
  const cancel = useCallback(() => {
    setPending(null)
  }, [])

  /**
   * Handle a line typed into the prompt.
   *
   * Returns `true` when the line was consumed by the prompt, so the
   * terminal knows NOT to treat it as a command.
   */
  const submit = useCallback(
    async (value) => {
      if (!pending) return false

      const trimmed = value.trim()

      if (!trimmed) {
        display({ text: 'Cancelled.', tone: 'default' })
        setPending(null)
        return true
      }

      if (pending.stage === 'username') {
        display({
          segments: [
            { text: pending.type === 'login' ? 'login: ' : 'Username: ', tone: 'prompt' },
            { text: trimmed },
          ],
        })
        setPending({ ...pending, stage: 'password', username: trimmed })
        return true
      }

      if (pending.stage === 'password') {
        display({
          segments: [
            { text: 'Password: ', tone: 'prompt' },
            { text: '••••••••' },
          ],
        })

        if (pending.type === 'login') {
          setPending(null)
          try {
            await signIn(pending.username, trimmed)
            display({ text: `Welcome back, ${pending.username}.`, tone: 'default' })
          } catch (err) {
            display({ text: err.message || 'Login failed.', tone: 'danger' })
          }
          return true
        }

        setPending({ ...pending, stage: 'confirm', password: trimmed })
        return true
      }

      // The confirm stage.
      display({
        segments: [
          { text: 'word: ', tone: 'prompt' },
          { text: '••••••••' },
        ],
      })

      if (trimmed !== pending.password) {
        display({ text: 'Passwords do not match. Please try again.', tone: 'default' })
        setPending({ type: 'register', stage: 'password', username: pending.username })
        return true
      }

      setPending(null)
      try {
        await signUp(pending.username, pending.password)
        display({
          text: `Registered successfully. Welcome, ${pending.username}!`,
          tone: 'default',
        })
        display({
          text: "You can now log in with 'login <username>'.",
          tone: 'default',
        })
      } catch (err) {
        display({ text: err.message || 'Registration failed.', tone: 'danger' })
      }
      return true
    },
    [pending, display, signIn, signUp],
  )

  return { pending, start, cancel, submit }
}

export default useAuthFlow
