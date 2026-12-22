/**
 * landing/src/data/games.js
 *
 * The three games, and the content of their pages.
 *
 * The sibling of `projects.js` — same shape, same media convention. The
 * project pages route renders both kinds from one template, which is why
 * the two files agree on every field.
 */

const games = {
  'in-between': {
    slug: 'in-between',
    name: 'In-Between',
    tagline: 'A browser card game about risk, reward, and the numbers in between.',
    description:
      "In-Between is a fast-paced card game playable in the browser. Two cards are dealt — bet on whether the next card falls between them. Simple rules, escalating stakes, and a satisfying loop that keeps you coming back for one more round.",
    tags: ['JavaScript', 'Browser Game', 'Card Game', 'CPU', 'Modes'],
    github: 'https://github.com/Homies-LLC/In-Between',
    playUrl: 'https://homies-llc.github.io/In-Between/',
    video: null,
    localVideo: '/games/in-between/demo.mp4',
    screenshots: [
      { src: '/games/in-between/screenshot-1.png', alt: 'In-Between screenshot 1' },
      { src: '/games/in-between/screenshot-2.png', alt: 'In-Between screenshot 2' },
      { src: '/games/in-between/screenshot-3.png', alt: 'In-Between screenshot 3' },
      { src: '/games/in-between/screenshot-4.png', alt: 'In-Between screenshot 4' },
      { src: '/games/in-between/screenshot-5.png', alt: 'In-Between screenshot 5' },
      { src: '/games/in-between/screenshot-6.png', alt: 'In-Between screenshot 6' },
    ],
  },

  sigil: {
    slug: 'sigil',
    name: 'Sigil: The City of Doors',
    tagline: 'A text adventure set in the multiverse nexus city of Sigil.',
    description:
      "Sigil: The City of Doors is a browser-based text adventure set in the iconic D&D planar nexus city. Navigate faction politics, explore the infinite maze of the Lady's city, and find the right door to the plane you're looking for — if you survive long enough.",
    tags: ['JavaScript', 'Browser Game', 'RPG', 'MUD-Inspired', 'WIP'],
    github: 'https://github.com/OrkoTheMage/Sigil-The-City-of-Doors',
    playUrl: 'https://orkothemage.github.io/Sigil-The-City-of-Doors/sigil.html',
    video: null,
    localVideo: '/games/sigil/demo.mp4',
    screenshots: [
      { src: '/games/sigil/screenshot-1.png', alt: 'Sigil screenshot 1' },
      { src: '/games/sigil/screenshot-2.png', alt: 'Sigil screenshot 2' },
      { src: '/games/sigil/screenshot-3.png', alt: 'Sigil screenshot 3' },
      { src: '/games/sigil/screenshot-4.png', alt: 'Sigil screenshot 4' },
      { src: '/games/sigil/screenshot-5.png', alt: 'Sigil screenshot 5' },
      { src: '/games/sigil/screenshot-6.png', alt: 'Sigil screenshot 6' },
    ],
  },

  venture: {
    slug: 'venture',
    name: 'Venture',
    tagline: 'A terminal-based RPG management game.',
    description:
      'Recruit heroes, send them on quests, manage your roster, and reclaim your ancestral estate. A CLI-based roguelike management game where you build your adventuring company from the ground up.',
    tags: ['Python', 'CLI', 'ASCII', 'RPG', 'Management', 'Idle Game'],
    github: 'https://github.com/OrkoTheMage/Venture',
    playUrl: null,
    video: null,
    localVideo: '/games/venture/demo.mp4',
    screenshots: [
      { src: '/games/venture/screenshot-1.png', alt: 'Venture screenshot 1' },
      { src: '/games/venture/screenshot-2.png', alt: 'Venture screenshot 2' },
      { src: '/games/venture/screenshot-3.png', alt: 'Venture screenshot 3' },
      { src: '/games/venture/screenshot-4.png', alt: 'Venture screenshot 4' },
      { src: '/games/venture/screenshot-5.png', alt: 'Venture screenshot 5' },
      { src: '/games/venture/screenshot-6.png', alt: 'Venture screenshot 6' },
    ],
  },
}

export { games }

export default games
