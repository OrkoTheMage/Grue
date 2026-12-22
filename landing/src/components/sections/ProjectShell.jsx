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
 *
 * ── Why the overlay sits INSIDE the elevated band ──────────────────────────
 *
 * This is the one place where the rebuild's markup has to copy the legacy
 * app's EXACTLY, and it is worth spelling out because getting it wrong
 * makes the overlay vanish with nothing in the console to say why.
 *
 * The legacy app's structure was:
 *
 *     .bg-canvas            (static)
 *       .bg-elev           (static, opaque background)
 *         .site-container
 *           .halftone-overlay   (position: fixed; z-index: 0)
 *           content             (position: relative; z-index: 2)
 *
 * The overlay is a POSITIONED element, so it paints in the positioned-
 * descendants layer — ABOVE the in-flow background of `.bg-elev` and
 * BELOW the content at `z-index: 2`. That is why the dither shows.
 *
 * The obvious-looking rewrite puts the overlay beside the elevated band
 * instead of inside it, and gives the band `position: relative; z-index: 1`
 * to keep it above the page background. That makes the band a stacking
 * context at level 1 — which paints ABOVE the overlay at level 0 — and the
 * band's opaque background hides the dither completely.
 *
 * So: the overlay goes INSIDE the elevated band, the band stays static,
 * and the content carries `z-index: 2`.
 */

const Root = styled.div`
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  background: ${colors.pageCanvas};
`

const Elevated = styled.div`
  position: relative;
  background: ${colors.surface};
  min-height: 100vh;
  min-height: 100dvh;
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

/**
 * The content layer.
 *
 * `z-index: 2` puts it above the overlay — the overlay is at 0, and the
 * content has to sit on top of the dither, not under it.
 */
const Content = styled.div`
  position: relative;
  z-index: 2;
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
      <Elevated>
        <Halftone aria-hidden="true" />
        <Content>
          <Container>{children}</Container>
        </Content>
      </Elevated>
    </Root>
  )
}
