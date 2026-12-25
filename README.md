# Compiled Opinion

Independent guides to learning to code online (Coddy, Scrimba, Udemy and free options, compared by the reader's goal), published at <https://compiledopinion.com>. Next.js (static export) and Fumadocs MDX, served by a Cloudflare Worker.

## Run

Requires Node.js 22.18 or newer (the scripts import TypeScript directly).

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>. `npm run preview` serves `out/` with Cloudflare's real routing and the `/go/` Worker at <http://localhost:8787>.

## Check

```bash
npm run check          # types, Worker tests, build, affiliate / export / link checks
npm run check:browser  # interactions and accessibility in Chrome, against out/ (BROWSER=firefox or webkit for the others; CI runs all three)
```

`check:browser` needs Chrome installed and a fresh `out/` from `check` or `build`. A pass does not prove WCAG 2.2 AA conformance, so still test keyboard, screen reader and touch by hand. `check-links` fails when a link points to a missing page or when a page has fewer than 2 other pages linking to it from their article body (breadcrumbs, contents, changelog, "Continue with" cards, header and footer don't count; several links from one page count once).

## Deploy

Deploys happen through CI only: merging to `main` runs `.github/workflows/ci.yml`, which runs both checks and then `wrangler deploy`. Do not run `npm run deploy` by hand.

- Repository secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- The build writes `sitemap.xml`, `robots.txt`, `llms.txt`, a `.md` copy of each indexable page, per-page OG images (`/og/<slug>.png`) and `_headers`.
- After release, submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Content model

Every page is `content/pages/<slug>.mdx` (`index.mdx` is the home page), URL `/<slug>/`. The frontmatter schema is `lib/schema.ts` and is enforced at build:

- `type`, `title` (the H1), `seoTitle` (60 characters at most, shares words with the title), `description` (120 to 160 characters)
- `datePublished`, `dateModified` (must equal `changelog[0].date`), `changelog`, `authors`, `hub`, `related` (exactly 3), `faq` (3 to 6), `products`, `primaryProduct`, `ogKicker`, `noindex`

The page template (`app/[[...slug]]/page.tsx`) renders the chrome from frontmatter: breadcrumbs, disclosure, the Updated / read time / authors chips, contents, changelog, related guides, the phone CTA bar, JSON-LD and metadata. MDX only holds the body, using the components in `components/mdx/`. Numbers that change (prices) come from dated files in `data/` through `<Price>`, never typed into MDX. Update `checkedAt` and `source` when you refresh a file.

## Blog and paid posts

A blog post is a page with `type: post` and `hub: blog`; `/blog/` lists it by itself. Leave `sponsor` out unless a company paid for the post. When one did, set `sponsor: "Company name"` and start `title`, `seoTitle` and `short` with `Ad: `. The page and the blog list then show "Paid advertisement", every plain outside link gets `rel="sponsored"` (do not use `<Source>` there), and the build fails until the company is named on the disclosure page. Reviews, comparisons and every other page type cannot have a sponsor.

## Affiliate model

`lib/affiliates.ts` is the only place affiliate parameters exist (Coddy OneLink and code, Scrimba `via`, Udemy tracking links from `data/udemy-courses.json`). In MDX:

- Link a merchant only with `<AffiliateLink product placement href="/path">` or `<CtaCard>`; `href` is a path on the merchant's site. A raw merchant URL fails `check-affiliates`.
- Cite a merchant's own help or terms page with `<Source href>`; it carries no tracking.
- The page HTML links to `/go/<product>/<placement>/?u=<path>`. The Worker (`worker/index.ts`) counts GET clicks from browsers (not link-preview bots) in the Workers Analytics Engine dataset `CLICKS` (product, placement, referring path, country, target path), then redirects with a 302. Anything invalid goes to the merchant's home page.
- `.md` copies and `llms.txt` use the direct affiliate URL.
- The disclosure sentence is added in the browser after load (the server HTML has an empty, reserved `<aside data-nosnippet>`), so readers without JavaScript see the links without it. This is an owner decision.
