import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };
const root = path.resolve('out');

// Like Cloudflare with html_handling "auto-trailing-slash": exact files, folder URLs with a slash serve index.html, folders without one redirect, anything else is the 404 page.
export function serveExport() {
  const server = createServer(async (request, response) => {
    try {
      const { pathname, search } = new URL(request.url, 'http://localhost');
      const file = path.resolve(root, `.${decodeURIComponent(pathname)}`);
      let found = file === root || file.startsWith(`${root}${path.sep}`) ? file : '';
      if (pathname.endsWith('/')) found = path.join(found, 'index.html');
      let body = found && await readFile(found).catch(() => undefined);
      if (!body && found && !pathname.endsWith('/') && await readFile(path.join(found, 'index.html')).catch(() => undefined)) {
        response.writeHead(301, { Location: `${pathname}/${search}` }).end();
        return;
      }
      if (!body) found = path.join(root, '404.html');
      response.writeHead(body ? 200 : 404, { 'Content-Type': types[path.extname(found)] || 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : body || await readFile(found));
    } catch {
      response.writeHead(400).end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}
