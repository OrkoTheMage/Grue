import styled from '@emotion/styled'

/**
 * landing/src/components/ui/VideoPlayer.jsx
 *
 * The demo video on a project page.
 *
 * The legacy app's player auto-plays, loops and mutes (a browser will not
 * autoplay with sound), and opens fullscreen when clicked. The mobile path
 * shows the same video with visible controls instead, because a phone user
 * wants to scrub it.
 *
 * The `controls` prop is what decides between them.
 */

const Frame = styled.div`
  display: flex;
  justify-content: center;
`

const Video = styled.video`
  border-radius: 8px;
  max-width: 1200px;
  width: 100%;
  cursor: pointer;
  transition: transform 150ms ease;

  &:hover {
    transform: scale(1.02);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover {
      transform: none;
    }
  }
`

export default function VideoPlayer({ src, type = 'video/mp4', controls = false }) {
  if (controls) {
    return (
      <Frame>
        <Video controls autoPlay muted loop playsInline>
          <source src={src} type={type} />
          Your browser does not support the video tag.
        </Video>
      </Frame>
    )
  }

  return (
    <Frame>
      <Video
        autoPlay
        muted
        loop
        playsInline
        onClick={(event) => event.currentTarget.requestFullscreen?.()}
      >
        <source src={src} type={type} />
        Your browser does not support the video tag.
      </Video>
    </Frame>
  )
}
