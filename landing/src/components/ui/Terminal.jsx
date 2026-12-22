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
 * ── The layout is the legacy app's, and the CHAIN of containers is part of
 *    it ──────────────────────────────────────────────────────────────────────
 *
 * The legacy app nested four elements, and the outer two are what make the
 * terminal sit where it sits:
 *
 *     .relative.min-h-screen.bg-black        ← the canvas
 *       .cli-container                       ← padding 20px, min-height 100vh
 *         .flex.items-center.justify-center
 *           .min-h-screen                    ← the CENTRING row
 *             .w-full.max-w-3xl.p-6          ← the 48rem block, padding 24px
 *
 * Three details fall out of that shape, and each one is easy to lose:
 *
 *   - The padding is INSIDE the 48rem block, not on the viewport. So the
 *     text starts 24px inside the block's edge, and the block's edge is
 *     what gets centred. Padding the viewport instead insets the text from
 *     the SCREEN, which is a different margin entirely.
 *   - The centring row has its OWN `min-height: 100vh`, INSIDE a container
 *     that also has `min-height: 100vh` and 20px of padding on each side.
 *     The document therefore ends up 40px taller than the viewport, and the
 *     scroll-to-bottom leaves the terminal sitting 40px higher than a naive
 *     centring would put it. That is the legacy app's exact position, and
 *     the difference is visible.
 *   - The 24px face and the 32px line height are the legacy app's
 *     `text-2xl`. The terminal's readability depends on them: the log lines
 *     are 32px tall with an 8px gap, and at anything tighter they crowd.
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
  min-height: 100vh;
  min-height: 100dvh;
  background: ${colors.canvas};
  color: ${colors.textPrimary};
  font-family: ${typography.mono};

  /* Scroll anchoring off.
   *
   * Chrome's scroll anchoring keeps the visual position stable when
   * content above the viewport changes size — which is exactly what the
   * terminal does, a line at a time. It would fight the terminal's own
   * scroll-to-bottom: the anchoring nudges the scroll up, the scroll
   * animates it back, and the two take turns. The legacy app never hit it
   * because its scroll target was a position the anchoring agreed with.
   */
  overflow-anchor: none;
`

const Frame = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 20px;
  min-height: 100vh;
  min-height: 100dvh;
`

const Center = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
`

const Block = styled.div`
  width: 100%;
  max-width: 48rem;
  padding: 1.5rem;
  box-sizing: border-box;

  ${media.mobile} {
    padding: 1rem;
  }
`

const Line = styled.div`
  margin-bottom: 0.5rem;
`

/**
 * The scroll anchor.
 *
 * The legacy app's was a bare empty `<div>` — height 0. A one-pixel
 * sentinel is a pixel the terminal does not have.
 *
 * It sits AFTER the prompt, at the very end of the block. The legacy app
 * put its sentinel at the end of the LOG, before the prompt — and reached
 * the bottom of the document only because `scrollIntoView`'s target
 * (the sentinel, near the end of a 940px document) clamped to the maximum
 * scroll. An anchor at the true end reaches the bottom directly, which is
 * the same result without depending on the clamp.
 */
const Sentinel = styled.div`
  height: 0;
`

export default function Terminal({ logs = [], onSurfaceClick, children }) {
  const endRef = useRef(null)

  useEffect(() => {
    // Scroll the WINDOW so the anchor's bottom sits at the viewport's
    // bottom, clamped to the maximum scroll.
    //
    // The legacy app used `scrollIntoView({behavior:'smooth'})`, whose
    // default is `block: 'start'` — align the anchor's TOP with the
    // viewport's top. For an anchor near the end of the document that asks
    // for a scroll past the bottom, which the browser clamps to the
    // maximum. The legacy terminal therefore sat 40px higher than a naive
    // centring would put it — the document is 40px taller than the viewport
    // (the frame's padding plus its own min-height), and the scroll ran to
    // the end of it.
    //
    // Asking for the bottom DIRECTLY lands in the same place without
    // depending on the clamp, and without the browser's focus-scroll
    // cancelling the animation halfway.
    const anchor = endRef.current
    if (!anchor) return

    const bottom = anchor.getBoundingClientRect().bottom + window.scrollY
    const max = document.documentElement.scrollHeight - window.innerHeight

    window.scrollTo({ top: Math.min(bottom, max), behavior: 'smooth' })
  }, [logs])

  return (
    <Surface onClick={onSurfaceClick} role="log" aria-live="polite">
      <Frame>
        <Center>
          <Block>
            {logs.map((entry, index) => (
              <Line key={index}>
                <LogLine entry={entry} />
              </Line>
            ))}
            {children}
            <Sentinel ref={endRef} />
          </Block>
        </Center>
      </Frame>
    </Surface>
  )
}
