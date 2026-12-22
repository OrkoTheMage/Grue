import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'

/**
 * landing/src/context/AuthContext.jsx
 *
 * The session.
 *
 * The context holds ONE piece of truth — the signed-in account — and the
 * three ways it changes: signing in, signing up, signing out.
 *
 * There is no token in the client. The server sets an httpOnly cookie and
 * the browser sends it; the client never sees it and never stores it. That
 * is the whole reason for the cookie design, and it is why this context
 * holds a name and nothing else.
 *
 * On boot the context asks the server who it is (`GET /api/auth/me`).
 * That call is what restores a session across a browser restart — the
 * session cookie outlives the browser, so a visitor who closed the tab and
 * came back is still signed in.
 */

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')

  /**
   * Ask the server who we are.
   *
   * A 401 is the expected answer for a visitor who is not signed in — it
   * is not an error, so it does not throw. Any OTHER failure (the API is
   * down, the network is out) is also swallowed: the CLI should still
   * render and still let a visitor type commands. It just cannot sign
   * anyone in.
   */
  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/auth/me')
      setUser(data.user)
    } catch {
      setUser(null)
    } finally {
      setStatus('ready')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // A CSRF token is needed before the first mutating request. The cookie
  // shares the session cookie's lifetime, so it is normally already there
  // — this covers the case where it is not.
  useEffect(() => {
    api.get('/auth/csrf').catch(() => {})
  }, [])

  const signIn = useCallback(async (name, password) => {
    const data = await api.post('/auth/login', { name, password })
    setUser(data.user)
    return data.user
  }, [])

  const signUp = useCallback(async (name, password) => {
    const data = await api.post('/auth/register', { name, password })
    setUser(data.user)
    return data.user
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // A failed sign-out must still clear the client, or the visitor is
      // stuck looking at a session they cannot end.
    }
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, status, signIn, signUp, signOut, refresh }),
    [user, status, signIn, signUp, signOut, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * The session, from inside the provider.
 *
 * Throws rather than returning `undefined` when used outside the provider
 * — a silent `undefined` would surface as a confusing "cannot read
 * property of undefined" deep inside a command handler.
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}

export default AuthContext
