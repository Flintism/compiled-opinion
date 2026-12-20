import TurndownService from 'turndown';
import { gfm } from '@joplin/turndown-plugin-gfm';

/** `/` -> `/index.md`, `/coddy-review.html` -> `/coddy-review.md` */
export const markdownRoute = (route) => (route === '/' ? '/index.md' : route.replace(/\.html$/, '.md'));

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
turndown.use(gfm);
// Left out: parts that need JavaScript or only repeat the page (contents, changelog, "Continue with" links,
// controls, the course list that the tables below it repeat). A rule, not turndown.remove(), so it beats the link rule.
turndown.addRule('skip', {
  filter: (node) => /^(?:script|style|svg|button|nav|input|select|textarea|label|output)$/i.test(node.nodeName)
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

/**
 * Markdown copy of one finished page: H1, a Source line, then the content of <main>, with absolute links.
 * @param {string} html final page HTML  @param {string} canonical absolute URL of the page
 */
export function pageToMarkdown(html, canonical) {
  let main = html.match(/<main[\s\S]*<\/main>/)?.[0];
  if (!main) throw new Error(`No <main> in ${canonical}`);
  const h1 = main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1) throw new Error(`No <h1> in ${canonical}`);
  main = main.replace(h1[0], '')
    // Adjacent elements ("$9.99" + "a month", date + reading time) would run together without a space.
    .replace(/(<\/(?:span|strong|b|em|i|time|small|a|div|p)>)(?=<(?:span|strong|b|em|i|time|small|a|div|p)\b)/g, '$1 ')
    .replace(/\b(href|src)="([^"]*)"/g, (m, attribute, value) =>
      /^[a-z][a-z\d+.-]*:/i.test(value) ? m : `${attribute}="${new URL(value, canonical).href}"`);
  const title = turndown.turndown(h1[1]).trim();
  const body = turndown.turndown(main).replace(/\n[ \t]+\n/g, '\n\n').replace(/\n{3,}/g, '\n\n')
    .replace(/^(- \[[^\n]*)\n\n(?=- \[)/gm, '$1\n').trim();
  return `# ${title}\n\nSource: ${canonical}\n\n${body}\n`;
}
