/**
 * landing/src/data/lines.js
 *
 * The CLI's canned responses — the greetings and the magic 8-ball's answers.
 *
 * Copy, not behaviour. The legacy app had them as two arrays inside
 * `utils/CLIUtils.js`.
 */

export const greetings = Object.freeze([
  'Hey there! Roll a dice, flip a coin, or ask the magic8ball!',
  'Hello, adventurer! Want to try your luck with a dice roll?',
  'Yo! Will it be heads or tails in your coin flip?',
  "Howdy! Say the secret word 'xyzzy' for a surprise!",
  "Ah, brave traveler, you've arrived. What's your next move?",
  'Greetings, wanderer! What adventure shall we embark on today?',
  'Hello, hero! The world awaits — what will you do now?',
  "Hey, adventurer! The journey is yours to shape — what's next?",
  'Welcome, traveler! Ready to explore the unknown?',
  "Ah, a new face! What's your first quest on this fine day?",
])

export const magic8BallResponses = Object.freeze([
  'It is certain.',
  'It is decidedly so.',
  'Without a doubt.',
  'Yes - definitely.',
  'You may rely on it.',
  'As I see it, yes.',
  'Most likely.',
  'Outlook good.',
  'Yes.',
  'Signs point to yes.',
  'Reply hazy, try again.',
  'Ask again later.',
  'Better not tell you now.',
  'Cannot predict now.',
  'Concentrate and ask again.',
  "Don't count on it.",
  'My reply is no.',
  'My sources say no.',
  'Outlook not so good.',
  'Very doubtful.',
])

export default { greetings, magic8BallResponses }
