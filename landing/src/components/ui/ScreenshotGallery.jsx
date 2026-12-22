import { useCallback, useEffect, useState } from 'react'
import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'
import { media } from '../../styles/breakpoints.js'

/**
 * landing/src/components/ui/ScreenshotGallery.jsx
 *
 * A grid of screenshots that opens into a lightbox.
 *
 * The legacy app used `react-masonry-css`. The rebuild uses a CSS grid:
 * three columns, two under 1024px, one under 640px. A masonry layout is
 * expressible in plain CSS, and the third-party library was the only CSS
 * framework in the project — the house rules leave no room for one.
 *
 * The lightbox is the legacy app's: click a thumbnail to open it, arrow
 * keys or the on-screen buttons to move, Escape or a click on the scrim to
 * close. The page behind it does not scroll while it is open.
 */

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;

  ${media.tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${media.mobile} {
    grid-template-columns: 1fr;
  }
`

const Thumb = styled.button`
  display: block;
  width: 100%;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;

  img {
    width: 100%;
    height: auto;
    display: block;
    border-radius: 4px;
  }
`

const Scrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${colors.scrim};
`

const Panel = styled.div`
  position: relative;
  max-width: 92vw;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;

  img {
    max-width: 92vw;
    max-height: 80vh;
    width: auto;
    height: auto;
    object-fit: contain;
    border-radius: 4px;
  }
`

const Tracker = styled.div`
  font-family: ${typography.mono};
  font-size: ${typography.sizeSmall};
  color: ${colors.textSecondary};
`

const Controls = styled.div`
  display: flex;
  gap: 0.75rem;
`

const Control = styled.button`
  padding: 0.5rem 1rem;
  border: 1px solid ${colors.borderStrong};
  border-radius: 4px;
  background: transparent;
  color: ${colors.textPrimary};
  font-family: ${typography.mono};
  font-size: ${typography.sizeSmall};
  cursor: pointer;

  &:hover {
    background: ${colors.textPrimary};
    color: ${colors.canvas};
  }
`

export default function ScreenshotGallery({ screenshots = [] }) {
  const [activeIndex, setActiveIndex] = useState(null)

  const isOpen = activeIndex !== null
  const total = screenshots.length

  const prev = useCallback(
    () => setActiveIndex((i) => (i - 1 + total) % total),
    [total],
  )
  const next = useCallback(() => setActiveIndex((i) => (i + 1) % total), [total])
  const close = useCallback(() => setActiveIndex(null), [])

  useEffect(() => {
    if (!isOpen) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') close()
      if (event.key === 'ArrowLeft') prev()
      if (event.key === 'ArrowRight') next()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, prev, next, close])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (total === 0) return null

  return (
    <>
      <Grid>
        {screenshots.map((shot, index) => (
          <Thumb key={shot.src} type="button" onClick={() => setActiveIndex(index)}>
            <img src={shot.src} alt={shot.alt} loading="lazy" />
          </Thumb>
        ))}
      </Grid>

      {isOpen && (
        <Scrim onClick={close} role="dialog" aria-modal="true">
          <Panel onClick={(event) => event.stopPropagation()}>
            <img
              src={screenshots[activeIndex].src}
              alt={screenshots[activeIndex].alt}
            />
            <Tracker>
              {activeIndex + 1} / {total}
            </Tracker>
            <Controls>
              {total > 1 && (
                <Control type="button" onClick={prev} aria-label="Previous screenshot">
                  [&lt;]
                </Control>
              )}
              <Control type="button" onClick={close} aria-label="Close">
                [x]
              </Control>
              {total > 1 && (
                <Control type="button" onClick={next} aria-label="Next screenshot">
                  [&gt;]
                </Control>
              )}
            </Controls>
          </Panel>
        </Scrim>
      )}
    </>
  )
}
