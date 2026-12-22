import styled from '@emotion/styled'
import { typography } from '../../styles/typography.js'

/**
 * landing/src/components/ui/TagChip.jsx
 *
 * A technology chip.
 *
 * The chip's SHAPE is a styled component; its COLOUR is data. The caller
 * passes a `palette` — `{ bg, color, border? }` — from
 * `data/tagColors.js`, and the chip renders it.
 *
 * That split is deliberate. The tag palettes are the official brand
 * colours of third-party technologies; they are content, and putting thirty
 * of them in `styles/colors.js` would turn the design system into a data
 * table. See the conventions §13 for the recorded exception.
 */

const Chip = styled.span`
  display: inline-block;
  font-family: ${typography.mono};
  font-weight: 700;
  font-size: 0.72rem;
  letter-spacing: 0.03em;
  padding: 0.35rem 0.8rem;
  border-radius: 4px;
  border: 1px solid ${({ $border }) => $border ?? 'transparent'};
  background: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
`

export default function TagChip({ label, palette }) {
  return (
    <Chip $bg={palette?.bg} $color={palette?.color} $border={palette?.border}>
      {label}
    </Chip>
  )
}
