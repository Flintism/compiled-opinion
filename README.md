# Compiled Opinion

An independent Coddy affiliate site built with Fumadocs. Edit guides in `content/docs/`; sidebar order lives in `content/docs/meta.json`.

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

GitHub Actions verifies root and project-path builds. A push to `fumadocs-rebuild` prepares a non-indexable preview artifact; it does not deploy. You can also build a release locally (or run **Verify static site** with `public_build` once the workflow is on GitHub’s default branch):

```bash
SITE_PUBLIC=1 SITE_BASE_PATH=/compiled-opinion npm run build
SITE_BASE_PATH=/compiled-opinion npm run check:export
```

After confirming that Coddy approves this site for the affiliate program, set `CODDY_AFFILIATE_REF` at build time. For the manual Actions build, use a repository variable of the same name. This identifier is public in the generated links; do not enter an account credential. If it is absent, the site links directly to Coddy without referral tracking.

When publication is approved, publish the checked `out/` contents to the existing Pages source (`gh-pages`, repository root), including `.nojekyll`. The workflow never writes to the publishing branch. Review redirects or retirements for old URLs first, and keep the previous Pages commit for rollback. Smoke-test the homepage, guides, search, and the Coddy destination after publishing.
