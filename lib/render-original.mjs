/** @param {string} html @param {string} basePath @param {string} [canonical] @param {boolean} [indexable] */
export function renderOriginal(html, basePath, canonical, indexable = true) {
  const publicBase = canonical && `${new URL(canonical).origin}${basePath}/`;
  return html
    // Keep the speech-control label aligned with both visible strings and
    // retain a name for the icon-only button on narrow screens.
    .replace('class="searchbtn" aria-label="Search the site"', 'class="searchbtn" aria-labelledby="site-search-label site-search-shortcut"')
    .replace('<span class="sb-label">', '<span class="sb-label" id="site-search-label">')
    .replace('<kbd class="sb-kbd">', ' <kbd class="sb-kbd" id="site-search-shortcut">')
    .replace('Links to Coddy are affiliate links.', 'Compiled Opinion is independent of Coddy.')
    .replace(/(<link rel="icon" href=")\/compiled-opinion\/assets\/favicon\.svg(?:\?[^"]*)?"/i, '$1/compiled-opinion/icon.svg"')
    .replace(/<link rel="canonical" href="[^"]*">\n?/i, '')
    .replace(/<meta name="robots" content="[^"]*">\n?/i, '')
    .replace(/(<head\b[^>]*>)([\s\S]*?)(<\/head>)/i, (_, open, head, close) => {
      // The old FAQ markup repeats editorial claims. Keep the visible FAQs;
      // Google no longer offers FAQ rich results.
      let metadata = head.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>\n?/g, (tag, json) =>
        JSON.parse(json)['@type'] === 'FAQPage' ? '' : tag);
      if (!metadata.includes('property="og:image:alt"')) {
        metadata = metadata.replace(/<meta property="og:image"[^>]*>/, '$&\n<meta property="og:image:alt" content="Compiled Opinion share card">');
      }
      return open + (publicBase ? metadata.replaceAll('https://flintism.github.io/compiled-opinion/', publicBase) : metadata) + close;
    })
    .replace(/(["'])\/compiled-opinion(?=\/|["'#?])/g, (_, quote) => `${quote}${basePath}`)
    .replace('</head>', canonical
      ? `<link rel="canonical" href="${canonical}">${indexable ? '' : '<meta name="robots" content="noindex,follow">'}</head>`
      : '<meta name="robots" content="noindex,nofollow"></head>');
}
