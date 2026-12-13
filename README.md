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

1. Review the [legacy URL inventory](research/legacy-url-inventory-2026-12-13.csv). Use Search Console clicks and backlinks to rank paths. Keep useful URLs when possible. Redirect only to pages that answer the same question. Get approval before retiring unmatched paths.
2. Confirm the production host supports the redirect plan and permits the editorial affiliate site. Test priority redirects and retired URLs on a staging host. Keep a record of the checked export and the last good production commit.
3. After approval, replace the old published tree with the checked public export and approved redirects. Don't copy over the old tree. If using the current GitHub Pages source (`gh-pages`, repository root), include `.nojekyll`.
4. Smoke-test the homepage, guides, search, sitemap, and Coddy destination after cutover. If a launch check fails, restore the last good publication and recheck key URLs.
