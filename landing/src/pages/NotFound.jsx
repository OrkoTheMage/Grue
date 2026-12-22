import { Link as RouterLink } from 'react-router-dom'
import styled from '@emotion/styled'
import TerminalShell from '../components/sections/TerminalShell.jsx'
import SEO from '../components/seo/SEO.jsx'
import { PixelText } from '../components/ui/index.js'
import { colors } from '../styles/colors.js'
import { typography } from '../styles/typography.js'

/**
 * landing/src/pages/NotFound.jsx
 *
 * The catch-all.
 *
 * It renders in the terminal shell rather than the project shell — a
 * visitor who typed a wrong URL gets the same kind of page they came for.
 */

const Page = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 1rem;
  width: 100%;
  max-width: 48rem;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  font-family: ${typography.mono};
  font-size: ${typography.size};
  color: ${colors.textPrimary};
`

const BackLink = styled(RouterLink)`
  color: ${colors.accent};
  text-decoration: underline;
`

export default function NotFound() {
  return (
    <>
      <SEO title="Not found" path="/404" />
      <TerminalShell>
        <Page>
          <PixelText as="h1" neon>
            404
          </PixelText>
          <p>There is nothing at this address.</p>
          <p>
            The grue has eaten it. <BackLink to="/">Go back to the terminal.</BackLink>
          </p>
        </Page>
      </TerminalShell>
    </>
  )
}
