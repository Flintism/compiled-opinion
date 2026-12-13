import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { renderOriginal } from '../lib/render-original.mjs';

// Next route handlers keep their route's extension on export. The homepage
// has no extension, so name its response for static directory-index servers.
renameSync('out/index', 'out/index.html');
const notFound = renderOriginal(readFileSync('content/original/404.html', 'utf8'), process.env.SITE_BASE_PATH || '');
writeFileSync('out/404.html', notFound);
