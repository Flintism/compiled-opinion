import TurndownService from 'turndown';
import { gfm } from '@joplin/turndown-plugin-gfm';

import { buildAffiliateUrl } from './affiliates.ts';

/** `/` -> `/index.md`, `/coddy-review/` -> `/coddy-review.md` */
export const markdownRoute = (route) => (route === '/' ? '/index.md' : `${route.replace(/\/$/, '')}.md`);

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
turndown.use(gfm);
// Left out: parts that need JavaScript or only repeat the page (contents, disclosure, changelog, "Continue with" links,
// controls, the course list that the tables below it repeat). A rule, not turndown.remove(), so it beats the link rule.
turndown.addRule('skip', {
  filter: (node) => /^(?:script|style|svg|button|nav|input|select|textarea|label|output|aside)$/i.test(node.nodeName) && !node.classList?.contains('slip')
    || node.hasAttribute?.('hidden') || node.hasAttribute?.('data-calc')
    || (node.nodeName === 'A' && node.classList.contains('anchor'))
    || (/^(?:DETAILS|DIV)$/.test(node.nodeName) && /^(?:tocbox|changelog|related|cidx-group)\b/.test(node.className)),
  replacement: () => '',
});

// Card links (title + description) become list items instead of one run-on line (or plain links inside a list item).
turndown.addRule('card', {
  filter: (node) => node.nodeName === 'A' && !!node.querySelector('.g-title'),
  replacement: (_, node) => {
    const title = node.querySelector('.g-title').textContent.trim();
    const rest = node.textContent.replace(title, '').replace(/\s+/g, ' ').trim();
    const link = `[${title}](${node.getAttribute('href')})${rest ? `: ${rest}` : ''}`;
    return node.parentNode.nodeName === 'LI' ? link : `\n- ${link}\n`;
  },
});

// Key numbers become a list: "- **6 energy** at a time on the free plan".
turndown.addRule('keynum', {
  filter: (node) => node.nodeName === 'DIV' && node.classList.contains('keynum'),
  replacement: (_, node) => `\n- **${node.querySelector('.kn-value')?.textContent.trim()}** ${turndown.turndown(node.querySelector('.kn-label')?.innerHTML ?? '').trim()}\n`,
});
// The receipt: a heading, then "- **Tested:** …" lines.
turndown.addRule('receipt-head', {
  filter: (node) => node.nodeName === 'P' && node.classList.contains('rc-head'),
  replacement: () => '\n### What this page is based on\n\n',
});
turndown.addRule('receipt-row', {
  filter: (node) => node.nodeName === 'DIV' && node.parentNode?.nodeName === 'DL' && !!node.querySelector('dt'),
  replacement: (_, node) => `- **${node.querySelector('dt').textContent.trim()}:** ${turndown.turndown(node.querySelector('dd')?.innerHTML ?? '').trim()}\n`,
});

// Claim blocks: the label must not run into the text ("**Coddy says:** …", "**Verdict: Holds up.** …").
turndown.addRule('claim-label', {
  filter: (node) => node.nodeName === 'SPAN' && /\b(?:claim-who|vchip)\b/.test(node.className),
  replacement: (content, node) => (node.classList.contains('vchip') ? `**Verdict: ${content.trim()}.**` : `**${content.trim()}:**`),
});

/**
 * Markdown copy of one finished page: H1, a Source line, then the content of <article>, with absolute links.
 * On-site /go/ links become the direct affiliate URL.
 * @param {string} html final page HTML  @param {string} canonical absolute URL of the page
 * @param {string} [names] "Coddy and Scrimba" on pages with products: the HTML fills its disclosure in on the client, so the copy states it here.
 */
export function pageToMarkdown(html, canonical, names) {
  let main = html.match(/<article[\s\S]*<\/article>/)?.[0];
  if (!main) throw new Error(`No <article> in ${canonical}`);
  const h1 = main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1) throw new Error(`No <h1> in ${canonical}`);
  main = main.replace(h1[0], '')
    // Adjacent elements ("$9.99" + "a month", date + reading time) would run together without a space.
    .replace(/(<\/(?:span|strong|b|em|i|time|small|a|div|p)>)(?=<(?:span|strong|b|em|i|time|small|a|div|p)\b)/g, '$1 ')
    .replace(/\b(href|src)="([^"]*)"/g, (m, attribute, value) => {
      const go = value.match(/^\/go\/([a-z]+)\/([a-z0-9-]+)\/\?u=(.*)$/);
      // md- marks clicks from the Markdown copies, which agents and AI answers read.
      if (go) return `${attribute}="${buildAffiliateUrl(go[1], decodeURIComponent(go[3].replace(/&amp;/g, '&')), `md-${go[2]}`)}"`;
      return /^[a-z][a-z\d+.-]*:/i.test(value) ? m : `${attribute}="${new URL(value, canonical).href}"`;
    });
  const title = turndown.turndown(h1[1]).trim();
  const body = turndown.turndown(main).replace(/\n[ \t]+\n/g, '\n\n').replace(/\n{3,}/g, '\n\n')
    .replace(/^(- [^\n]*)\n\n(?=- )/gm, '$1\n')
    // The pagehead chips read as one line: "Updated 20 Dec 2026 · 4 min read · By …".
    .replace(/^(Updated .+?) (\d+ min read) (By .+)$/m, '$1 · $2 · $3').trim();
  const disclosure = names ? `We earn a commission if you buy through the ${names} links on this page: ${new URL('/disclosure/', canonical).href}\n\n` : '';
  return `# ${title}\n\nSource: ${canonical}\n\n${disclosure}${body}\n`;
}
