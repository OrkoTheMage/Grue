import styled from '@emotion/styled'
import ProjectShell from '../components/sections/ProjectShell.jsx'
import SEO from '../components/seo/SEO.jsx'
import { Button, PixelText } from '../components/ui/index.js'
import { colors } from '../styles/colors.js'
import { typography } from '../styles/typography.js'
import { media } from '../styles/breakpoints.js'

/**
 * landing/src/pages/Resume.jsx
 *
 * The resume — a PDF embedded from Google Drive, with a download button
 * and a share button.
 *
 * The legacy app's layout, unchanged.
 */

const RESUME_ID = '1RUb7drGO2No6hOZZQpOc8LyiLllscEFJ'

const Page = styled.div`
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  box-sizing: border-box;

  ${media.mobile} {
    padding: 1rem;
  }
`

const Breadcrumb = styled.nav`
  margin-bottom: 2rem;
  align-self: flex-start;
`

const Frame = styled.iframe`
  border: none;
  max-width: 1000px;
  max-height: 80vh;
  width: 100%;
  aspect-ratio: 8.5 / 11;
  height: auto;
  border-radius: 8px;
`

const Actions = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
`

const Footer = styled.footer`
  display: flex;
  justify-content: flex-end;
  margin-top: 2rem;
`

export default function Resume() {
  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      await navigator.share({ title: 'My Resume', url }).catch(() => {})
      return
    }
    await navigator.clipboard?.writeText(url)
  }

  return (
    <>
      <SEO
        title="Resume"
        description="OrkoTheMage's professional resume."
        path="/resume"
      />
      <ProjectShell>
        <Page>
          <Breadcrumb>
            <PixelText as="span" neon small style={{ fontSize: '0.5rem' }}>
              grue.sh / resume
            </PixelText>
          </Breadcrumb>

          <Frame
            src={`https://drive.google.com/file/d/${RESUME_ID}/preview?usp=embed_googleplus`}
            title="Resume"
            allow="fullscreen"
          />

          <Actions>
            <Button
              variant="alt"
              href={`https://drive.google.com/uc?export=download&id=${RESUME_ID}`}
            >
              Download
            </Button>
            <Button variant="alt" onClick={share}>
              Share
            </Button>
          </Actions>

          <Footer>
            <PixelText as="span" small style={{ fontSize: '0.45rem' }}>
              grue.sh
            </PixelText>
          </Footer>
        </Page>
      </ProjectShell>
    </>
  )
}
