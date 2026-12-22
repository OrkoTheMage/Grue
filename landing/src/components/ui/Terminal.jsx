import { useEffect, useRef } from 'react'
import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'
import { media } from '../../styles/breakpoints.js'
import LogLine from './LogLine.jsx'

/**
 * landing/src/components/ui/Terminal.jsx
 *
 * The terminal surface — the black canvas, the log, and the scrolling.
 *
 * The log is an array of entries. `LogLine` renders each one.
 *
 * The scroll behaviour is the legacy app's: the log scrolls to the bottom
 * whenever it changes, smoothly. The scroll is anchored to a sentinel
 * element at the end of the list rather than to the container, so it
 * behaves the same whether the terminal is the page's only content (as on
 * the CLI route) or one section of a longer page.
 *
 * The click-to-focus behaviour is the legacy app's too: clicking anywhere
 * on the terminal moves the caret into the input. That is a convenience
 * for anyone who clicks around while reading.
 */

const Surface = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 20px;
  min-height: 100vh;
  background: ${colors.canvas};
  color: ${colors.textPrimary};
  font-family: ${typography.mono};

  ${media.mobile} {
    padding: 12px;
  }
`

const Log = styled.div`
  width: 100%;
  max-width: 48rem;
  margin: 0 auto;
`

const Line = styled.div`
  margin-bottom: 0.5rem;
`

const Sentinel = styled.div`
  height: 1px;
`

export default function Terminal({ logs = [], onSurfaceClick, children }) {
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <Surface onClick={onSurfaceClick} role="log" aria-live="polite">
      <Log>
        {logs.map((entry, index) => (
          <Line key={index}>
            <LogLine entry={entry} />
          </Line>
        ))}
        <Sentinel ref={endRef} />
      </Log>
      {children}
    </Surface>
  )
}
