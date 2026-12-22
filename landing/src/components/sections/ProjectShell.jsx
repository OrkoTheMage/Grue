import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { halftoneShift, halftoneFlicker } from '../../styles/animations.js'
import { media } from '../../styles/breakpoints.js'

/**
 * landing/src/components/sections/ProjectShell.jsx
 *
 * The shell the project and game pages live in: the halftone overlay over
 * an elevated band.
 *
 * The halftone is two stacked layers — a drifting dot pattern and a
 * flickering wash — implemented here with pseudo-elements. The legacy app
 * had them as `::before` and `::after` on a `.halftone-overlay` class; the
 * rebuild keeps the same structure and the same keyframes.
 */

const Root = styled.div`
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  background: ${colors.pageCanvas};
`

const Halftone = styled.div`
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;

  &::before,
  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  &::before {
    background-image:
      radial-gradient(circle, ${colors.halftoneDot} 1px, transparent 1px),
      radial-gradient(circle, ${colors.halftoneDotSoft} 1px, transparent 1px);
    background-size: 8px 8px, 16px 16px;
    background-position: 0 0, 6px 8px;
    mix-blend-mode: screen;
    opacity: 0.42;
    transform: translateZ(0);
    will-change: transform, opacity;
    animation: ${halftoneShift} 3.2s steps(6, end) infinite;
  }

  &::after {
    background-color: ${colors.halftoneWash};
    mix-blend-mode: screen;
    opacity: 0.35;
    will-change: background-color, opacity;
    animation: ${halftoneFlicker} 2.2s steps(6, end) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before,
    &::after {
      animation: none;
    }
  }
`

const Elevated = styled.div`
  position: relative;
  z-index: 1;
  background: ${colors.surface};
  min-height: 100vh;
  min-height: 100dvh;
`

const Container = styled.div`
  max-width: 1960px;
  width: 100%;
  margin-left: auto;
  margin-right: auto;
  box-sizing: border-box;
  padding-left: 1rem;
  padding-right: 1rem;

  ${media.mobile} {
    padding-left: 0.75rem;
    padding-right: 0.75rem;
  }
`

export default function ProjectShell({ children }) {
  return (
    <Root>
      <Halftone aria-hidden="true" />
      <Elevated>
        <Container>{children}</Container>
      </Elevated>
    </Root>
  )
}
