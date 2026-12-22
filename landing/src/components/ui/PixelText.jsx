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

export default function PixelText({ as = 'span', neon = false, children, ...rest }) {
  const Component = neon ? Neon : Base
  return (
    <Component as={as} {...rest}>
      {children}
    </Component>
  )
}
