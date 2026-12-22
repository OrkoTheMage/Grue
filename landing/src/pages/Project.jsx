import { useParams } from 'react-router-dom'
import styled from '@emotion/styled'
import ProjectShell from '../components/sections/ProjectShell.jsx'
import SEO from '../components/seo/SEO.jsx'
import NotFound from './NotFound.jsx'
import { Button, PixelText, ScreenshotGallery, TagChip, VideoPlayer } from '../components/ui/index.js'
import { colors } from '../styles/colors.js'
import { typography } from '../styles/typography.js'
import { media } from '../styles/breakpoints.js'
import projects from '../data/projects.js'
import games from '../data/games.js'
import { projectTagColors, gameTagColors, tagPalette } from '../data/tagColors.js'
import { Github, Play } from 'lucide-react'

/**
 * landing/src/pages/Project.jsx
 *
 * The project and game pages — one route, one template, two data sets.
 *
 * The legacy app had a `pages/api`-style dynamic route that served both,
 * and the rebuild keeps that: the two kinds of thing differ only in which
 * data file they come from and which tag palette they use.
 *
 * The route is `/:slug`, so it has to cope with a slug it does not know.
 * The catch-all route renders `<NotFound />` for those.
 */

const Page = styled.div`
  max-width: 1000px;
  width: 100%;
  margin: 0 auto;
  padding: 2.5rem 2rem 4rem;
  box-sizing: border-box;

  ${media.mobile} {
    padding: 1.5rem 1rem 3rem;
  }
`

const Breadcrumb = styled.nav`
  margin-bottom: 3rem;
`

const Title = styled.h1`
  margin: 0 0 1.25rem;
  font-size: clamp(1.1rem, 3.5vw, 2rem);
  line-height: 1.5;
  color: ${colors.textPrimary};
`

const Tagline = styled.p`
  max-width: 640px;
  margin: 0 0 1.75rem;
  font-size: 1.05rem;
  line-height: ${typography.lineHeightLead};
  color: ${colors.textPrimary};
`

const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2rem;
`

const Actions = styled.div`
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
`

const Divider = styled.hr`
  border: none;
  border-top: 1px solid ${colors.borderBright};
  margin: 3rem 0;
`

const Section = styled.section`
  margin-bottom: 3.5rem;
`

const SectionTitle = styled.h2`
  margin: 0 0 1.25rem;
  font-size: 0.85rem;
`

const Body = styled.p`
  max-width: 720px;
  margin: 0;
  font-size: ${typography.sizeBody};
  line-height: ${typography.lineHeightBody};
  color: ${colors.textPrimary};
`

const TextBox = styled.div`
  padding: 1.5rem;
  border: 1px solid ${colors.borderStrong};
  border-radius: 4px;
  background: ${colors.canvas};
`

const Placeholder = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 800px;
  height: 360px;
  border: 2px dashed ${colors.borderSubtle};
  border-radius: 8px;
  background: ${colors.surfaceWash};
  font-family: ${typography.pixel};
  font-size: ${typography.sizePlaceholder};
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: ${colors.textGhost};
`

const Footer = styled.footer`
  display: flex;
  justify-content: flex-end;
`

const FooterText = styled.span`
  font-size: 0.45rem;
  color: ${colors.textPrimary};
`

export default function Project() {
  const { slug } = useParams()

  const project = projects[slug]
  const game = games[slug]
  const item = project || game

  if (!item) {
    // An unknown slug is a 404, not a page that says "nothing here". The
    // catch-all route cannot catch it — `/:slug` matches every single
    // segment — so the project route renders the not-found page itself.
    return <NotFound />
  }

  const isProject = Boolean(project)
  const palette = isProject ? projectTagColors : gameTagColors
  const itemType = isProject ? 'projects' : 'games'

  return (
    <>
      <SEO
        title={item.name}
        description={item.tagline}
        path={`/${item.slug}`}
        type="article"
      />
      <ProjectShell>
        <Page>
          <Breadcrumb>
            <PixelText as="span" neon small style={{ fontSize: '0.5rem' }}>
              grue.sh / {itemType} / {item.slug}
            </PixelText>
          </Breadcrumb>

          <header style={{ marginBottom: '3.5rem' }}>
            <Title>
              <PixelText as="span">{item.name}</PixelText>
            </Title>

            <Tagline>{item.tagline}</Tagline>

            <TagRow>
              {item.tags.map((tag) => (
                <TagChip key={tag} label={tag} palette={tagPalette(tag, palette)} />
              ))}
            </TagRow>

            <Actions>
              {item.github && item.slug !== 'cli-system-fetch' && (
                <Button variant="external" href={item.github}>
                  <Github size={18} />
                  GitHub
                </Button>
              )}
              {item.playUrl && (
                <Button variant="play" href={item.playUrl}>
                  <Play size={18} />
                  Play
                </Button>
              )}
            </Actions>
          </header>

          <Divider />

          <Section>
            <SectionTitle>
              <PixelText as="span" neon>
                About
              </PixelText>
            </SectionTitle>
            <TextBox>
              <Body>{item.description}</Body>
            </TextBox>
          </Section>

          <Divider />

          <Section>
            <SectionTitle>
              <PixelText as="span" neon>
                Video Demo
              </PixelText>
            </SectionTitle>

            {item.localVideo ? (
              <VideoPlayer
                src={item.localVideo}
                type={item.localVideo.endsWith('.webm') ? 'video/webm' : 'video/mp4'}
                controls={!isProject}
              />
            ) : item.video ? (
              <div
                style={{
                  borderRadius: '8px',
                  overflow: 'hidden',
                  maxWidth: '1200px',
                  aspectRatio: '16/9',
                }}
              >
                <iframe
                  src={item.video}
                  width="100%"
                  height="100%"
                  style={{ display: 'block', border: 'none' }}
                  allowFullScreen
                  title={`${item.name} demo video`}
                />
              </div>
            ) : (
              <Placeholder>video coming soon</Placeholder>
            )}
          </Section>

          <Divider />

          <Section>
            <SectionTitle>
              <PixelText as="span" neon>
                Screenshots
              </PixelText>
            </SectionTitle>

            {item.screenshots?.length > 0 ? (
              <ScreenshotGallery screenshots={item.screenshots} />
            ) : (
              <Placeholder style={{ height: '220px' }}>screenshots coming soon</Placeholder>
            )}
          </Section>

          <Divider />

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
