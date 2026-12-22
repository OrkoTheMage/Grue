import { useEffect } from 'react'
import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'

/**
 * landing/src/components/ui/Modal.jsx
 *
 * A dialog.
 *
 * The mobile file tree's "open this" dialog is the only one today, but the
 * primitive is generic: a scrim, a panel, and a title.
 *
 * The scrim closes the dialog on a click; the panel stops the click from
 * reaching it. Escape closes it too, and the page behind it does not
 * scroll while it is open.
 */

const Scrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: ${colors.scrim};
`

const Panel = styled.div`
  width: 100%;
  max-width: 24rem;
  padding: 1.5rem;
  border: 1px solid ${colors.borderStrong};
  border-radius: 8px;
  background: ${colors.canvas};
  color: ${colors.textPrimary};
  font-family: ${typography.mono};
`

const Title = styled.div`
  margin-bottom: 0.5rem;
  font-size: 1.125rem;
  color: ${colors.prompt};
`

const Body = styled.div`
  margin-bottom: 1rem;
  font-size: 0.75rem;
  color: ${colors.textMuted};
`

const Pre = styled.pre`
  margin: 0 0 1rem;
  font-family: ${typography.mono};
  font-size: 0.75rem;
  color: ${colors.prompt};
  white-space: pre-wrap;
`

const Actions = styled.div`
  display: flex;
  gap: 0.75rem;
`

export default function Modal({ title, children, actions, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <Scrim onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <Panel onClick={(event) => event.stopPropagation()}>
        {title && <Title>{title}</Title>}
        {children}
        {actions && <Actions>{actions}</Actions>}
      </Panel>
    </Scrim>
  )
}

export { Pre, Body }
