import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'
import { neonGlow } from '../../styles/animations.js'

/**
 * landing/src/components/ui/PixelText.jsx
 *
 * The project pages' pixel typeface.
 *
 * Two things travel together: the pixel face and its rendering rules
 * (`-webkit-font-smoothing: none` and friends — the legacy app's
 * `.pixel-font` class). Splitting them meant the legacy app could end up
 * with the face but not the rendering, which is what makes a pixel font
 * look blurry.
 *
 * `neon` adds the green glow the project pages' headings carry.
 */

const Base = styled.span`
  font-family: ${typography.pixel};
  ${typography.pixelSmoothing};
  letter-spacing: ${typography.pixelTracking};
  color: ${colors.textPrimary};
`

const Neon = styled(Base)`
  color: ${colors.neon};
  animation: ${neonGlow} 1.5s ease-in-out infinite alternate;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

/**
 * The SMALL tracking.
 *
 * The legacy app had two pixel classes: `.pixel-font` (tracking 0.07em) for
 * the headings, and `.pixel-font-small` (tracking 0.01em) for the breadcrumb,
 * the buttons and the footer. The small one is not merely a smaller size —
 * it is a different tracking, and the pixel face is unreadable at 0.07em
 * below about a rem.
 */
const Small = styled(Base)`
  letter-spacing: ${typography.pixelTrackingSmall};
`

export default function PixelText({
  as = 'span',
  neon = false,
  small = false,
  children,
  ...rest
}) {
  const Component = small ? Small : Base
  const Styled = neon ? Neon : Component

  return (
    <Styled as={as} {...rest}>
      {children}
    </Styled>
  )
}
