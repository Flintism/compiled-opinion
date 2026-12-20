const STATUS_TOKEN = 'Links to Coddy are affiliate links.';

/** The sentence every page uses to state the affiliate relationship. */
export const affiliateStatus = (ref) => ref
  ? 'Links to Coddy are affiliate links. I may earn a commission if you subscribe.'
  : 'Links to Coddy carry no affiliate code, so I earn nothing from them.';

/**
 * @param {string} html
 * @param {{ canonical?: string, indexable?: boolean, ref?: string, markdown?: string, llms?: string }} options
 * No `canonical` (the 404 page) means noindex. `markdown` and `llms` are the absolute URLs of this page's .md copy and of llms.txt.
 */
export function renderOriginal(html, { canonical, indexable = true, ref, markdown, llms }) {
  let out = html.replaceAll(STATUS_TOKEN, affiliateStatus(ref));
  if (ref) {
    out = out.replace(/(href="https:\/\/coddy\.tech\/onboard)(\?[^"#]*)?"/g, (_, url, query) =>
      `${url}${query ? `${query}&amp;` : '?'}ref=${encodeURIComponent(ref)}"`);
  }
  const alternates = indexable && markdown && llms
    ? `<link rel="alternate" type="text/markdown" href="${markdown}"><link rel="describedby" type="text/markdown" href="${llms}">`
    : '';
  return out.replace('</head>', canonical
    ? `<link rel="canonical" href="${canonical}">${indexable ? alternates : '<meta name="robots" content="noindex,follow">'}</head>`
    : '<meta name="robots" content="noindex,nofollow"></head>');
}
