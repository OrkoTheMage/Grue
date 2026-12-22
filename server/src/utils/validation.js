import { body, validationResult } from 'express-validator'
import {
  NAME_PATTERN,
  NAME_MIN_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_BYTES,
} from './authConstants.js'
import { isStatKey } from './statsConstants.js'
import { isSecretName } from './secretsConstants.js'

/**
 * server/src/utils/validation.js
 *
 * The request validators, built with express-validator so the rule and the
 * message live side by side and cannot drift apart.
 *
 * Every mutating route runs its validators first and then `validate`,
 * which turns a failure into a 400 carrying the FIRST message. One message
 * rather than a list: the CLI shows the message to a visitor in a terminal,
 * and a list of three complaints is noise.
 */

/** The account name. Trimmed, pattern-checked, length-checked. */
export const nameValidator = body('name')
  .isString()
  .withMessage('Name is required')
  .bail()
  .trim()
  .custom((value) => NAME_PATTERN.test(value))
  .withMessage(
    `Name must be ${NAME_MIN_LENGTH}-${NAME_MAX_LENGTH} characters: letters, digits, underscore or hyphen`,
  )

/**
 * The password.
 *
 * The maximum is checked in BYTES, not characters — bcryptjs truncates at
 * 72 bytes, so a 40-character password made of multi-byte characters would
 * otherwise be silently hashed as if it were shorter, and two different
 * passwords would open the same account.
 */
export const passwordValidator = body('password')
  .isString()
  .withMessage('Password is required')
  .bail()
  .custom((value) => Buffer.byteLength(value, 'utf8') <= PASSWORD_MAX_BYTES)
  .withMessage(`Password must be at most ${PASSWORD_MAX_BYTES} bytes`)
  .isLength({ min: PASSWORD_MIN_LENGTH })
  .withMessage(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`)

/** The name of the stat counter to increment. */
export const statKeyValidator = body('statKey')
  .isString()
  .withMessage('statKey is required')
  .bail()
  .custom((value) => isStatKey(value))
  .withMessage('Unknown stat')

/** The name of the discovered secret. */
export const secretNameValidator = body('name')
  .isString()
  .withMessage('name is required')
  .bail()
  .custom((value) => isSecretName(value))
  .withMessage('Unknown secret')

/**
 * The terminal middleware of a validator chain: turns any accumulated
 * failure into a 400.
 */
export const validate = (req, res, next) => {
  const result = validationResult(req)
  if (result.isEmpty()) return next()
  return res.status(400).json({ error: result.array()[0].msg })
}

export default {
  nameValidator,
  passwordValidator,
  statKeyValidator,
  secretNameValidator,
  validate,
}
