import { useCallback, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useTerminal } from '../hooks/useTerminal.js'
import { useCommandHistory } from '../hooks/useCommandHistory.js'
import { useAuthFlow } from '../hooks/useAuthFlow.js'
import { useStats } from '../hooks/useStats.js'
import { useSecrets } from '../hooks/useSecrets.js'
import { useTouchDevice } from '../hooks/useTouchDevice.js'
import { useCommandLine } from '../hooks/useCommandLine.js'
import { useStartupMessage } from '../hooks/useStartupMessage.js'
import TerminalShell from '../components/sections/TerminalShell.jsx'
import MobileFileTree from '../components/mobile/MobileFileTree.jsx'
import SEO from '../components/seo/SEO.jsx'
import { Prompt, Terminal } from '../components/ui/index.js'

/**
 * landing/src/pages/Home.jsx
 *
 * The CLI — the landing page.
 *
 * Everything on this page is a HOOK: the log, the command history, the
 * account prompt, the counters, the secrets, the device check. The page
 * itself composes them and renders the shell. That is the conventions'
 * page rule (premier-tax §3): a page holds imports, page-specific styled
 * components, hook calls, and a clean JSX return.
 *
 * A touch device gets the mobile file tree instead. That is not a
 * viewport decision — it is a device-capability one, and it lives in
 * `useTouchDevice`.
 */
export default function Home() {
  const auth = useAuth()
  const terminal = useTerminal()
  const history = useCommandHistory()
  const touchDevice = useTouchDevice()

  const [currentDir, setCurrentDir] = useState('/')
  const [startupComplete, setStartupComplete] = useState(false)
  const [startTime] = useState(() => Date.now())

  const inputRef = useRef(null)

  const stats = useStats({ user: auth.user })
  const secrets = useSecrets({ user: auth.user, display: terminal.display })

  const authFlow = useAuthFlow({
    signIn: auth.signIn,
    signUp: auth.signUp,
    display: terminal.display,
  })

  const { run } = useCommandLine({
    terminal,
    authFlow,
    auth,
    stats,
    secrets,
    currentDir,
    setCurrentDir,
    onCommand: history.push,
    startTime,
  })

  const onStartupComplete = useCallback(() => setStartupComplete(true), [])

  useStartupMessage({
    display: terminal.display,
    replaceById: terminal.replaceById,
    onComplete: onStartupComplete,
  })

  /** Put the caret at the end of the input, after a history recall. */
  const focusAtEnd = useCallback((value) => {
    requestAnimationFrame(() => {
      const input = inputRef.current
      if (!input) return
      input.focus()
      const length = value.length
      input.setSelectionRange(length, length)
    })
  }, [])

  const handleKeyDown = useCallback(
    async (event) => {
      if (event.key === 'Enter') {
        const value = terminal.input
        terminal.setInput('')
        await run(value)
        return
      }

      if (event.key === 'ArrowUp') {
        const previous = history.previous()
        if (previous !== null) {
          terminal.setInput(previous)
          focusAtEnd(previous)
        }
        return
      }

      if (event.key === 'ArrowDown') {
        const next = history.next()
        terminal.setInput(next ?? '')
        focusAtEnd(next ?? '')
      }
    },
    [terminal, history, run, focusAtEnd],
  )

  // ── The touch device's file tree ─────────────────────────────────────────
  if (touchDevice) {
    return (
      <>
        <SEO path="/" />
        <MobileFileTree />
      </>
    )
  }

  // ── The prompt's shape, per state ────────────────────────────────────────
  const pending = authFlow.pending

  const prompt = (() => {
    if (!startupComplete) return null

    if (pending) {
      if (pending.stage === 'username') {
        return {
          label: pending.type === 'login' ? 'login:' : 'Username:',
          type: 'text',
        }
      }
      return {
        label: pending.stage === 'confirm' ? 'Confirm password:' : 'Password:',
        type: 'password',
      }
    }

    return {
      label: auth.user ? `${auth.user.name}@system:` : 'system:',
      path: `~${currentDir}`,
      marker: '$',
      type: 'text',
    }
  })()

  return (
    <>
      <SEO path="/" />
      <TerminalShell>
        <Terminal
          logs={terminal.logs}
          onSurfaceClick={() => inputRef.current?.focus()}
        >
          {prompt && (
            <Prompt
              ref={inputRef}
              label={prompt.label}
              path={prompt.path}
              marker={prompt.marker}
              type={prompt.type}
              value={terminal.input}
              onChange={(event) => terminal.setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
          )}
        </Terminal>
      </TerminalShell>
    </>
  )
}
