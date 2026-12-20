import { origin } from '../lib/origin.mjs';

export const site = {
  name: 'Compiled Opinion',
  origin,
  tagline: 'Independent guides to Coddy and the apps beginners compare it with',
  // Chrome lists slugs only. Every visible label comes from the page's own `short` (or title), so one URL has one name everywhere.
  // Hub pages, in header order; `hub` in a page's frontmatter points at one of these slugs.
  hubs: ['coddy-review', 'coddy-alternatives', 'how-to-learn-coding-online'] as string[],
  nav: ['coddy-review', 'coddy-alternatives', 'how-to-learn-coding-online', 'coddy-finish-date-calculator'],
  footer: [
    { label: 'Guides', slugs: ['guides'] },
    { label: 'About this site', slugs: ['about', 'contact', 'advertise'] },
    { label: 'Legal', slugs: ['disclosure', 'privacy', 'terms'] },
  ],
  // Copy for the phone bar, per product (device-aware wording is phase 3).
  cta: {
    coddy: { title: 'Coddy’s free plan', text: 'No card · every course open', label: 'Get Coddy’s free app', path: '/onboard' },
    scrimba: { title: 'Scrimba’s free lessons', text: 'Try one in your browser', label: 'Try a lesson', path: '/' },
    udemy: { title: 'Udemy', text: '', label: 'See the course', path: '/' },
  },
  organization: { name: 'Compiled Opinion', url: `${origin}/` },
  // The about page does not exist yet (phase 2); the Person @ids point at it so they stay stable.
  authors: {
    yassine: {
      id: 'yassine',
      name: 'Yassine El Haddad',
      role: 'Co-author',
      sameAs: ['https://github.com/yel-hadd', 'https://www.linkedin.com/in/yassine-el-haddad/'],
    },
    saad: {
      id: 'saad',
      name: 'Saad El Haddad',
      role: 'Co-author',
      sameAs: [] as string[], // TODO(owner): Saad's profile links and bio
    },
  },
} as const;

export type AuthorId = keyof typeof site.authors;
