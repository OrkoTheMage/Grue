import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'

/**
 * landing/src/components/ui/Button.jsx
 *
 * The one button primitive.
 *
 * Four variants, each mapping to a ROLE on the surface rather than to a
 * look:
 *
 *   solid    — the page's primary action. At most one per surface.
 *   alt      — a secondary action. Several are fine.
 *   external — a link out to somewhere else (GitHub). Inverts on hover.
 *   play     — a link out to a playable build. Greens on hover.
 *
 * The rule (premier-tax §13.1): pick a variant per call site, and never
 * style a Button with a custom override to imitate one of the registered
 * variants. A custom override is the signal that a variant is missing.
 *
 * A button that is not a real action — a modal's close icon, a chip
 * toggle, an inline link that looks like a button — is intentionally NOT a
 * Button. It has its own shape and is not subject to this mapping.
 *
 * Every colour below is a token from `styles/colors.js`. The variant map
 * is a function of the whole palette, so it lives here rather than being
 * spread across the call sites.
 */

const StyledButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 1.4rem;
  border-radius: 6px;
  font-family: ${typography.pixel};
  font-size: 0.55rem;
  letter-spacing: ${typography.pixelTrackingSmall};
  text-decoration: none;
  cursor: pointer;
  transition:
    background 150ms ease,
    color 150ms ease,
    border-color 150ms ease;

  ${({ $variant }) => {
    switch ($variant) {
      case 'solid':
        return `
          background: ${colors.surfaceInverse};
          color: ${colors.canvas};
          border: 1px solid ${colors.surfaceInverse};
          &:hover {
            background: ${colors.textMuted};
            border-color: ${colors.textMuted};
          }
        `
      case 'alt':
        return `
          background: transparent;
          color: ${colors.textPrimary};
          border: 1px solid ${colors.borderStrong};
          &:hover {
            background: ${colors.textPrimary};
            color: ${colors.canvas};
          }
        `
      case 'external':
        return `
          background: ${colors.githubSurface};
          color: ${colors.textPrimary};
          border: 1px solid ${colors.borderSubtle};
          &:hover {
            background: ${colors.githubSurfaceHover};
            color: ${colors.githubSurface};
          }
        `
      case 'play':
        return `
          background: ${colors.githubSurface};
          color: ${colors.textPrimary};
          border: 1px solid ${colors.borderSubtle};
          &:hover {
            background: ${colors.playSurface};
          }
        `
      default:
        return `
          background: transparent;
          color: ${colors.textPrimary};
          border: 1px solid ${colors.borderSubtle};
        `
    }
  }}
`

export default function Button({
  variant = 'alt',
  as = 'button',
  type = 'button',
  href,
  target,
  rel,
  children,
  ...rest
}) {
  if (as === 'a' || href) {
    return (
      <StyledButton
        as="a"
        $variant={variant}
        href={href}
        target={target}
        rel={rel ?? 'noopener noreferrer'}
        {...rest}
      >
        {children}
      </StyledButton>
    )
  }

  return (
    <StyledButton $variant={variant} type={type} {...rest}>
      {children}
    </StyledButton>
  )
}
