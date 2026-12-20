/** @param {string} route */
export function isIndexableRoute(route) {
  // Catalogue entries remain browsable/searchable on-site. Do not publish
  // them to search engines until their individual editorial value is reviewed.
  return route !== '/404.html' && !route.startsWith('/courses/');
}
