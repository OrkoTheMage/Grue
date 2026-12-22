/**
 * landing/src/data/contact.js
 *
 * The contact details the CLI's `cat contactinfo.md` prints, and the mobile
 * file tree's contact folder shows.
 *
 * This is the one place the site publishes an email address, a phone number
 * and a GitHub handle. The CLI's `open github` command reads the same
 * values, so there is one place to change them.
 */

export const contact = Object.freeze({
  email: 'aeryngrindle@gmail.com',
  phone: '(281) 759-2177',
  github: 'OrkoTheMage',
  githubUrl: 'https://github.com/OrkoTheMage',
})

export default contact
