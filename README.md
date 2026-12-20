# Compiled Opinion

Independent guides to Coddy for beginners, published at <https://compiledopinion.com>. The guides are hand-edited HTML in `content/original/`, with styles and scripts in `public/assets/`. Next.js and Fumadocs export them as a static site, together with a small MDX section in `content/docs/` (`noindex`, not in the sitemap).

## Run

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>.

## Check

```bash
npm run check          # types, render and search tests, build, export checks
npm run check:browser  # interactions and accessibility in Chrome, against out/
```

`check:browser` needs Chrome installed and a fresh `out/` from `check` or `build`. A pass does not prove WCAG 2.2 AA conformance, so still test keyboard, screen reader and touch by hand.

`npm run preview` serves `out/` with Cloudflare's real routing at <http://localhost:8787>.

## Deploy

Merging to `main` deploys. `.github/workflows/ci.yml` runs both checks on every pull request and push, and on a push to `main` it then runs `npm run deploy` (`wrangler deploy` with `wrangler.jsonc`) to publish `out/` to Cloudflare Workers at the root of `compiledopinion.com`.

- Repository secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Repository variable: `CODDY_AFFILIATE_REF` (optional, see below).
- The build writes `robots.txt`, `llms.txt`, a `.md` copy of each indexable page, and Cloudflare's `_redirects` and `_headers`. The key facts at the top of `llms.txt` come from `content/llms-intro.md`; update that file when prices or test dates change.
- After release, submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Editing content

Edit the HTML in `content/original/` in place. Course pages in `content/original/courses/` are generated; change the template copy with a script, not by hand. Keep `content/original/index.json` (the site search list) in step with each page's H1 and meta description. Date every price and set the visible Updated date and `dateModified` together when a page changes in substance.

After changing a file in `public/assets/`, change the `?v=` value in the pages that load it.

## Affiliate code

Links to Coddy carry no code by default, and every page says so. Set `CODDY_AFFILIATE_REF` at build time (locally, or as the repository variable) to add `ref=<code>` to every `https://coddy.tech/onboard` link. An empty value counts as unset. The variable also switches the disclosure on every page to "affiliate links". Confirm the link format in Coddy's dashboard first, and never put an account credential in the variable.
