# Compiled Opinion

A Fumadocs test site. Its starter guide lives in `content/docs/` as MDX, with sidebar order in `content/docs/meta.json`.

## Run locally

Use Node.js 22 or newer:

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>.

## Build a static export

```bash
npm run typecheck
npm run build
```

Serve `out/` with a static host. No Node.js server is needed in production. For a host that serves the site under `/compiled-opinion/` instead of the domain root, use `SITE_BASE_PATH=/compiled-opinion npm run build` and mount `out/` at that path. For GitHub Pages publishing from a branch, include an empty `.nojekyll` in the published export so `_next/` is served.

This rebuild does not change the existing GitHub Pages deployment.
