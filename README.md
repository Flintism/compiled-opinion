# Compiled Opinion

An independent Coddy affiliate site built with Fumadocs. `content/original/` contains the original templates, and `public/assets/` contains their styles and tools. Fumadocs registers the original URLs and supplies their search listings. `npm run import:original` restores the pinned original snapshot. The separate `/docs/` section uses MDX in `content/docs/`.

## Run locally

Use Node.js 22 or newer:

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>.

For OpenCode contributors, `npx skills install --agent opencode -y` restores the React, interface, and writing skills recorded in `skills-lock.json`. They are not runtime dependencies.

## Build a static export

```bash
npm run typecheck
npm run build
npm run check:export
```

Serve `out/` over HTTP. No Node.js server is needed in production. For the GitHub Pages project URL, use `SITE_BASE_PATH=/compiled-opinion` for both `npm run build` and `npm run check:export`, and mount `out/` at that URL path.

## Accessibility release checks

Run these against a freshly built preview export, not the development server:

```bash
npx playwright install chromium
npm run check:a11y
npm run check:interactions
```

`check:a11y` runs axe against original pages, docs, and the custom HTTP 404 in light and dark mode at six widths (320, 390, 768, 1024, 1280, and 1440 CSS pixels). It records each scan and items requiring manual review in `a11y-report.json`. Use `A11Y_ROUTES=/,/docs/ A11Y_WIDTHS=320,1440` for a quick rerun, `A11Y_EXPORT` for a saved export, `A11Y_REPORT` to name the report, or `CHROME_PATH` to use an installed Chromium. Repeat with `SITE_BASE_PATH=/compiled-opinion` when checking an export built with that base path.

`check:interactions` tests keyboard skip links, docs navigation, both search interfaces, the mobile docs sidebar, theme persistence, and calculator result and failure states. `npm run serve:export` opens a loopback-only preview with a real custom 404; set `PORT` if port 3000 is occupied. This test server is not intended for public hosting.

An automated pass does not establish WCAG 2.2 AA conformance. Review contrast items flagged for manual inspection, test keyboard and screen-reader flows, and check reflow and touch on actual devices. Keep Lighthouse lab reports separate from PageSpeed Insights/CrUX field results. Do not publish until the coverage and remaining issues have been reviewed.

## Prepare a release

GitHub Actions verifies preview and public build modes. A push to `fumadocs-rebuild` uploads `github-pages-preview`, which search engines should not index. Never publish that artifact. To prepare `github-pages-public-export`, run **Verify static site** with `public_build` once the workflow is on GitHub’s default branch. Neither build deploys.

To build and check a public export locally:

```bash
SITE_PUBLIC=1 SITE_BASE_PATH=/compiled-opinion npm run build
SITE_PUBLIC=1 SITE_BASE_PATH=/compiled-opinion npm run check:export
```

The default public origin is `https://flintism.github.io`. If the host changes, pass `SITE_ORIGIN` to both commands. The checker verifies page canonicals, sitemap URLs, and indexing rules.

All Actions artifacts use direct, untracked Coddy links. Before enabling tracking, confirm program approval and verify the dashboard-issued link. Only then set the public `CODDY_AFFILIATE_REF` at build time if it matches that link format. Never enter an account credential.

## Launch checklist

1. The [13 December legacy URL inventory](research/legacy-url-inventory-2026-12-13.csv) is historical; do not apply its proposed redirects. The current export retains those routes. Verify them against the current production property before cutover. Course detail pages stay reachable and in site search, but have `noindex,follow` and stay out of the public sitemap. Do not retire or move a URL without approval.
2. Confirm the production host supports the redirect plan and permits the editorial affiliate site. Test priority redirects and retired URLs on a staging host. Keep a record of the checked export and the last good production commit.
3. After approval, replace the old published tree with the checked public export and approved redirects. Don't copy over the old tree. If using the current GitHub Pages source (`gh-pages`, repository root), include `.nojekyll`.
4. Smoke-test the homepage, guides, search, sitemap, and Coddy destination after cutover. If a launch check fails, restore the last good publication and recheck key URLs.
