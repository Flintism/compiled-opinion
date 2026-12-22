import { origin } from '../lib/origin.mjs';

export const site = {
  name: 'Compiled Opinion',
  origin,
  tagline: 'Independent guides to learning to code online: apps and courses compared, with dated facts',
  // Chrome lists slugs only. Every visible label comes from the page's own `short` (or title), so one URL has one name everywhere.
  // Hub pages, in header order; `hub` in a page's frontmatter points at one of these slugs.
  hubs: ['how-to-learn-coding-online', 'reviews', 'coddy-review', 'compare', 'tools'] as string[],
  nav: ['how-to-learn-coding-online', 'reviews', 'compare', 'tools'],
  footer: [
    { label: 'Guides', slugs: ['guides'] },
    { label: 'About this site', slugs: ['about', 'contact', 'advertise'] },
    { label: 'Legal', slugs: ['disclosure', 'privacy', 'terms'] },
  ],
  // Copy for the phone bar, per product. A page's first <CtaCard> for the product overrides label and path.
  // On phones Coddy's link may open the app store, so the text covers the app and the web.
  cta: {
    coddy: { title: 'Coddy', text: 'Free app or web · daily energy limit', label: 'Start Coddy’s free plan', path: '/onboard' },
    scrimba: { title: 'Scrimba', text: 'Free courses in your browser', label: 'Try a free Scrimba course', path: '/learn-html-and-css-c0p' },
    udemy: { title: 'Udemy', text: '', label: 'See the course on Udemy', path: '/' },
  },
  organization: { name: 'Compiled Opinion', url: `${origin}/` },
  // The Person @ids point at /about/#<id>, where each author has a section.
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
