import data from '../data/coddy-courses.json';

export type Course = { slug: string; title: string; lessons: number; category: string; path: string };

/** Coddy's catalogue as we crawled it on 18 Nov 2026. `path` is the part of the landing URL after coddy.tech. */
export const courses: Course[] = (data.courses as [string, string, number, string, string][]).map(([slug, title, lessons, category, url]) => ({
  slug, title, lessons, category, path: new URL(url).pathname,
}));
export const crawlDate = data.date;
export const courseBySlug = (slug: string) => courses.find((c) => c.slug === slug);

/** Reading order of the hub: the languages first, the long tail last. */
const ORDER = ['Core languages', 'Maths and science', 'Data, AI and office', 'Chess', 'Networking and security', 'Data structures, algorithms and interview prep', 'App and game development', 'Guided projects', 'Short courses and challenge packs'];
export const categoryId = (name: string) => `cg-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
export const categories = ORDER.map((name) => ({
  name, id: categoryId(name),
  courses: courses.filter((c) => c.category === name).sort((a, b) => a.title.localeCompare(b.title)),
}));
