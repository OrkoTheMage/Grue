import { useEffect, useState } from 'react'
import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { flicker } from '../../styles/animations.js'

/**
 * landing/src/components/ui/CRTOverlay.jsx
 *
 * The CRT overlay — the scanlines and the travelling horizontal line.
 *
 * The legacy app drew this with two CSS classes and a `useState` counter
 * that incremented a pixel every 16ms. The same thing happens here, in
 * Emotion, with the scanlines as a repeating gradient and the travelling
 * line as an absolutely-positioned element.
 *
 * The interval is 16ms — one frame at 60fps. The line wraps at the window
 * height and starts again at the top.
 *
 * The overlay is `pointer-events: none` and sits above the content in the
 * stacking order, so it never intercepts a click: the terminal's input
 * stays usable.
 */

const Container = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: transparent;
  overflow: hidden;
  z-index: 999;
  pointer-events: none;
`

const Scanlines = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(
    to bottom,
    ${colors.crtLine} 0px,
    ${colors.crtLine} 2px,
    transparent 2px,
    transparent 4px
  );
  z-index: 1;
  animation: ${flicker} 0.5s infinite alternate;
`

const Sweep = styled.div`
  position: absolute;
  left: 0;
  width: 100%;
  height: 1.5px;
  background: linear-gradient(
    to right,
    ${colors.crtSweepFade} 0%,
    ${colors.crtSweep} 50%,
    ${colors.crtSweep} 51%,
    ${colors.crtSweepFade} 100%
  );
  opacity: 0.1;
  z-index: 2;
  border-radius: 50%;
  animation: ${flicker} 0.5s infinite alternate;
`

export default function CRTOverlay() {
  const [linePosition, setLinePosition] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setLinePosition((prev) => (prev >= window.innerHeight ? 0 : prev + 1))
    }, 16)

    return () => clearInterval(interval)
  }, [])

  return (
    <Container aria-hidden="true">
      <Scanlines />
      <Sweep style={{ top: `${linePosition}px` }} />
    </Container>
  )
}
