/** @param {string} route */
export function isIndexableRoute(route) {
  // Catalogue pages stay searchable on-site but out of search engines; /docs/ duplicates root pages.
  return route !== '/404.html' && !route.startsWith('/courses/') && route !== '/docs' && !route.startsWith('/docs/');
}
