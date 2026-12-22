import { useEffect, useState } from 'react'
import styled from '@emotion/styled'
import { Button, CRTOverlay, Modal } from '../ui/index.js'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'
import { media } from '../../styles/breakpoints.js'
import projects from '../../data/projects.js'
import games from '../../data/games.js'
import { contact } from '../../data/contact.js'
import { SITE_ROOT } from '../../data/filesystem.js'

/**
 * landing/src/components/mobile/MobileFileTree.jsx
 *
 * The touch device's version of the site.
 *
 * This is NOT a `ui/` primitive — it knows about projects, games and
 * contact details, so it is app-aware. It lives in its own folder under
 * `components/` (premier-tax §13.1 allows one such folder per frontend).
 *
 * It is the legacy app's `MobileFileTree`, unchanged in behaviour: the
 * same directories, the same `[DIR]` / `[LNK]` markers, the same modal,
 * and the same "return" row at the bottom of every directory.
 *
 * The URLs it opens are RELATIVE (`SITE_ROOT`), which is what makes them
 * work unchanged at `grue.vercel.app` and at `grue.sh` alike.
 */

const Root = styled.div`
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  background: ${colors.canvas};
  color: ${colors.textPrimary};
`

const Content = styled.div`
  position: relative;
  z-index: 2;
  padding: 20px;
  min-height: 100vh;
  min-height: 100dvh;

  ${media.mobile} {
    padding: 12px;
  }
`

const Inner = styled.div`
  width: 100%;
  max-width: 42rem;
  margin: 0 auto;
  padding: 1rem 0 2rem;
`

const Brand = styled.div`
  margin-bottom: 1rem;
  font-family: ${typography.mono};
  font-size: 1.125rem;
  color: ${colors.prompt};
`

const Path = styled.div`
  margin-bottom: 1.5rem;
  font-family: ${typography.mono};
  font-size: ${typography.sizeSmall};
  color: ${colors.accentLight};
`

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`

const Row = styled.button`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  padding: 0.75rem;
  border: none;
  border-radius: 4px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 150ms ease;

  &:hover {
    background: ${colors.surfaceHover};
  }

  color: ${({ $tone }) => $tone};
`

const RowName = styled.span`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-family: ${typography.mono};
  font-size: ${typography.sizeSmall};
`

const Marker = styled.span`
  flex-shrink: 0;
`

const Label = styled.span`
  font-weight: 700;
`

const Description = styled.span`
  padding-left: 2.25rem;
  font-family: ${typography.mono};
  font-size: 0.75rem;
  opacity: 0.7;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const ROW_TONES = {
  dir: colors.accentLight,
  link: colors.prompt,
  play: colors.warning,
  file: colors.textMuted,
  back: colors.textPrimary,
}

const MARKERS = {
  dir: '[DIR]',
  link: '[LNK]',
  play: '[PLY]',
  file: '[TXT]',
  back: '[..]',
}

/**
 * The tree, as data.
 *
 * The legacy app built this inline on every render. It is data, and it is
 * built once.
 */
const buildDirectories = () => ({
  '/': [
    { name: 'projects', type: 'dir', target: '/projects' },
    { name: 'games', type: 'dir', target: '/games' },
    { name: 'contact', type: 'dir', target: '/contact' },
  ],
  '/projects': [
    ...Object.values(projects).map((project) => ({
      name: project.name,
      type: 'link',
      url: `${SITE_ROOT}/${project.slug}`,
      description: project.tagline,
    })),
    { name: 'return', type: 'back', target: '/' },
  ],
  '/games': [
    ...Object.values(games).map((game) => ({
      name: game.name,
      type: 'link',
      url: game.playUrl || `${SITE_ROOT}/${game.slug}`,
      description: game.tagline,
    })),
    { name: 'return', type: 'back', target: '/' },
  ],
  '/contact': [
    {
      name: 'GitHub',
      type: 'link',
      url: contact.githubUrl,
      description: 'View my GitHub profile',
    },
    {
      name: 'Resume',
      type: 'link',
      url: `${SITE_ROOT}/resume`,
      description: 'View my resume',
    },
    {
      name: 'contactinfo.md',
      type: 'file',
      content: `Email: ${contact.email}\nGitHub: ${contact.githubUrl}`,
    },
    { name: 'return', type: 'back', target: '/' },
  ],
})

const DIRECTORIES = buildDirectories()

export default function MobileFileTree() {
  const [currentDir, setCurrentDir] = useState('/')
  const [selected, setSelected] = useState(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [currentDir])

  const items = DIRECTORIES[currentDir] ?? []

  const handleClick = (item) => {
    if (item.type === 'dir' || item.type === 'back') {
      setCurrentDir(item.target)
      return
    }
    setSelected(item)
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setSelected(null)
  }

  return (
    <Root>
      <CRTOverlay />
      <Content>
        <Inner>
          <Brand>grue.sh</Brand>
          <Path>{currentDir}</Path>
          <List>
            {items.map((item, index) => (
              <Row
                key={`${item.name}-${index}`}
                type="button"
                $tone={ROW_TONES[item.type] ?? colors.textPrimary}
                onClick={() => handleClick(item)}
              >
                <RowName>
                  <Marker>{MARKERS[item.type] ?? '[   ]'}</Marker>
                  <Label>{item.name}</Label>
                </RowName>
                {item.description && <Description>{item.description}</Description>}
              </Row>
            ))}
          </List>
        </Inner>
      </Content>

      {showModal && selected && (
        <Modal
          title={selected.type === 'file' ? `─── ${selected.name} ───` : selected.name}
          onClose={closeModal}
          actions={
            selected.type === 'file' ? null : (
              <>
                <Button variant="alt" onClick={closeModal} style={{ flex: 1 }}>
                  Cancel
                </Button>
                <Button
                  variant="solid"
                  onClick={() => {
                    window.open(selected.url, '_blank', 'noopener,noreferrer')
                    closeModal()
                  }}
                  style={{ flex: 1 }}
                >
                  {selected.type === 'play' ? 'Play' : 'Open'}
                </Button>
              </>
            )
          }
        >
          {selected.type === 'file' ? (
            <pre
              style={{
                margin: 0,
                fontFamily: typography.mono,
                fontSize: '0.75rem',
                color: colors.prompt,
                whiteSpace: 'pre-wrap',
              }}
            >
              {selected.content}
            </pre>
          ) : (
            <>
              {selected.description && (
                <div
                  style={{
                    marginBottom: '1rem',
                    fontFamily: typography.mono,
                    fontSize: '0.75rem',
                    color: colors.textMuted,
                  }}
                >
                  {selected.description}
                </div>
              )}
              <div
                style={{
                  marginBottom: '1rem',
                  fontFamily: typography.mono,
                  fontSize: '0.75rem',
                  color: colors.textFaint,
                }}
              >
                [{selected.type === 'play' ? 'PLAY' : 'OPEN'}]{' '}
                {selected.type === 'play'
                  ? 'Opens game in browser'
                  : 'Opens project page'}
              </div>
            </>
          )}
        </Modal>
      )}
    </Root>
  )
}
