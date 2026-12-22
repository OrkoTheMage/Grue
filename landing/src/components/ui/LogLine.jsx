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
  line-height: ${typography.lineHeightTerminal};
  /* "pre", not "pre-wrap".
   *
   * A terminal line does not wrap. The legacy app used whitespace-pre on
   * its log lines, and it matters: the tips line starts with the U+25A0
   * BLACK SQUARE character, whose advance width is not a whole monospace
   * cell, so the line is a hair wider than the block. "pre-wrap" breaks it
   * onto two lines where the legacy app let it run over. "pre" is what the
   * legacy did. */
  white-space: pre;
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
 * The legacy app had the logo start invisible and fade it in once the typing
 * was done. The rebuild does the same inside React: the entry carries an
 * `ascii` flag and the animation runs from the moment it is added.
 *
 * SOLID, at the original size and position.
 *
 * The art is drawn from block characters that fill their em box, so it only
 * reads as whole letters when the rows TOUCH. The legacy app's 1.3333 line
 * height left an 8px gap between every row, which segmented the letters.
 *
 * The fix keeps the legacy's 24px face (so the art is exactly the 720px text
 * column wide, no overhang) and a line height of 1 (rows touch), then stretches
 * the art vertically by 1.3333 so it is the legacy's 320px tall again. A CSS
 * transform does not take up layout space, so the art sits in a Frame that
 * reserves the 320px itself; without it the stretched art overlaps the tips.
 */
const AsciiFrame = styled.div`
  height: 320px;
`

const Ascii = styled.pre`
  margin: 0;
  font-family: ${typography.mono};
  font-size: ${typography.size};
  line-height: 1;
  white-space: pre;
  color: ${colors.textPrimary};
  transform: scaleY(1.3333);
  transform-origin: top left;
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
    return (
      <AsciiFrame>
        <Ascii>{text}</Ascii>
      </AsciiFrame>
    )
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
