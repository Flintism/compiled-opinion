import { origin } from '@/lib/origin.mjs';

export const siteName = 'Compiled Opinion';
export const siteDescription = 'Independent guides to Coddy for beginners. Find out what to try for free and when it might make sense to pay.';

/** Absolute URL of an exported file such as /llms.txt, without adding a trailing slash. */
export const fileUrl = (file: string) => `${origin}${file}`;

export const siteUrl = (route: string) => fileUrl(route.endsWith('.html') ? route : route.replace(/\/?$/, '/'));
