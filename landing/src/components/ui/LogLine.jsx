import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'
import { glow, fadeIn } from '../../styles/animations.js'
import { toneColors, TONES } from '../../utils/tones.js'

/**
 * landing/src/components/ui/LogLine.jsx
 *
 * One line of terminal output.
 *
 * The log is an array of ENTRIES — not a tree of React elements. The
 * command handlers in `utils/commands/` produce the entries; this component
 * decides how they look. That split is what keeps the handlers pure and
 * lets the whole log be inspected by the smoke.
 *
 * An entry is one of two shapes:
 *
 *   { text, tone, href }        — one run of text.
 *   { segments: [{ text, tone }] } — a line made of differently-coloured
 *                                  runs. The `ls` command needs this: its
 *                                  output is one row in which the
 *                                  navigable directories are blue and the
 *                                  files are white, exactly as the legacy
 *                                  app rendered it.
 *
 * A line with a `href` renders as a link. It is the one piece of markup
 * the log carries, and it exists for one case: `cat contactinfo.md`, whose
 * GitHub line is a link in the legacy app too.
 */

const Line = styled.div`
  font-family: ${typography.mono};
  font-size: ${typography.size};
  line-height: 1.35;
  white-space: pre-wrap;
  word-break: break-word;
  color: ${({ $tone }) => toneColors[$tone] ?? toneColors[TONES.default]};

  a {
    color: ${colors.accent};
    text-decoration: underline;
  }
`

const Segment = styled.span`
  color: ${({ $tone }) => toneColors[$tone] ?? toneColors[TONES.default]};
`

/**
 * The ASCII logo.
 *
 * The legacy app had the logo start invisible (`.ascii-text { opacity: 0 }`)
 * and fade it in by adding a class to the element once the typing was
 * done — a `document.querySelector` and a `classList.add` from outside
 * React.
 *
 * The rebuild does the same thing without leaving React: the entry carries
 * an `ascii` flag, and the animation runs from the moment the entry is
 * added. The glow runs forever; the fade runs once.
 */
const Ascii = styled.pre`
  margin: 0;
  font-family: ${typography.mono};
  font-size: ${typography.size};
  line-height: 1.2;
  white-space: pre;
  color: ${colors.textPrimary};
  animation: ${glow} 1.5s ease-in-out infinite alternate, ${fadeIn} 1.5s ease-in;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 1;
  }
`

export default function LogLine({ entry }) {
  if (!entry) return null

  const { text, tone = TONES.default, href, segments, ascii } = entry

  if (ascii) {
    return <Ascii>{text}</Ascii>
  }

  if (segments) {
    return (
      <Line $tone={tone}>
        {segments.map((segment, index) => (
          <Segment key={index} $tone={segment.tone ?? tone}>
            {segment.text}
          </Segment>
        ))}
      </Line>
    )
  }

  if (href) {
    return (
      <Line $tone={tone}>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {text}
        </a>
      </Line>
    )
  }

  return <Line $tone={tone}>{text}</Line>
}
