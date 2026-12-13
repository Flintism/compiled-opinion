/** @param {string} html @param {string} basePath @param {string} [canonical] */
export function renderOriginal(html, basePath, canonical) {
  return html
    .replace(/<link rel="canonical" href="[^"]*">\n?/i, '')
    .replace(/<meta name="robots" content="[^"]*">\n?/i, '')
    .replace(/(["'])\/compiled-opinion(?=\/|["'#?])/g, (_, quote) => `${quote}${basePath}`)
    .replace('</head>', canonical
      ? `<link rel="canonical" href="${canonical}"></head>`
      : '<meta name="robots" content="noindex,nofollow"></head>');
}
