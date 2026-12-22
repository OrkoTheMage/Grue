import styled from '@emotion/styled'
import { CRTOverlay } from '../ui/index.js'
import { colors } from '../../styles/colors.js'

/**
 * landing/src/components/sections/TerminalShell.jsx
 *
 * The shell the CLI lives in: the CRT overlay, over a black canvas.
 *
 * The overlay is `position: fixed` and `pointer-events: none`, so it sits
 * above everything without intercepting a click — the terminal's input
 * stays usable.
 */

const Root = styled.div`
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  background: ${colors.canvas};
  color: ${colors.textPrimary};
`

export default function TerminalShell({ children }) {
  return (
    <Root>
      <CRTOverlay />
      {children}
    </Root>
  )
}
