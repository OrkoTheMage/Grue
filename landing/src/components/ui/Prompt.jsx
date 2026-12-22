import { forwardRef } from 'react'
import styled from '@emotion/styled'
import { colors } from '../../styles/colors.js'
import { typography } from '../../styles/typography.js'

/**
 * landing/src/components/ui/Prompt.jsx
 *
 * The prompt line — the `user@system:~/dir $` and the input beside it.
 *
 * The prompt has three states, and they are the whole of the CLI's
 * multi-stage auth flow's visible side:
 *
 *   normal  — `user@system:~/dir $` and a text input.
 *   auth    — `login:` / `Username:` / `Password:` / `Confirm password:`
 *             and an input of the matching type.
 *
 * The input is transparent and borderless, with a BLOCK caret — the legacy
 * app's `.cli-input` class. A block caret is the terminal's voice; the
 * default bar belongs to a form.
 *
 * The width comes from the terminal's BLOCK, not from here: the legacy app
 * had one `max-w-3xl` element holding both the log and the prompt, and a
 * second width rule on the prompt would only be a second thing to keep in
 * step.
 */

const Row = styled.div`
  display: flex;
  align-items: center;
  margin-top: 3rem;
  font-family: ${typography.mono};
  font-size: ${typography.size};
`

const Prompt = styled.span`
  flex-shrink: 0;
  padding-right: 0.5rem;
  color: ${({ $tone }) => ($tone === 'default' ? colors.prompt : colors.prompt)};
`

const Path = styled.span`
  flex-shrink: 0;
  padding-right: 0.5rem;
  color: ${colors.accent};
`

const Marker = styled.span`
  flex-shrink: 0;
  padding-right: 0.5rem;
  color: ${colors.textPrimary};
`

const Input = styled.input`
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  padding: 0;
  color: ${colors.textPrimary};
  font-family: ${typography.mono};
  font-size: ${typography.size};
  line-height: ${typography.lineHeightTerminal};
  caret-color: ${colors.textPrimary};
  caret-shape: block;

  &::placeholder {
    color: ${colors.textFaint};
  }
`

const PromptInput = forwardRef(function PromptInput(
  { label = '', path = '', marker = '', type = 'text', value, onChange, onKeyDown, autoFocus },
  ref,
) {
  return (
    <Row>
      {label && <Prompt $tone="prompt">{label}</Prompt>}
      {path && <Path>{path}</Path>}
      {marker && <Marker>{marker}</Marker>}
      <Input
        ref={ref}
        type={type}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />
    </Row>
  )
})

export default PromptInput
