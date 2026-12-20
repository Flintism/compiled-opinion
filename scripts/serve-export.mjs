import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

export function serveExport({ directory = 'out', base = '', port = 0 } = {}) {
  const root = path.resolve(directory);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (base && url.pathname === base) {
        response.writeHead(308, { Location: `${base}/${url.search}` }).end();
        return;
      }
      const pathname = url.pathname.startsWith(`${base}/`) ? decodeURIComponent(url.pathname.slice(base.length)) : '';
      let file = pathname ? path.resolve(root, `.${pathname}`) : '';
      if (file !== root && !file.startsWith(`${root}${path.sep}`)) file = '';
      let body;
      if (file) {
        if (pathname.endsWith('/')) file = path.join(file, 'index.html');
        body = await readFile(file).catch(() => undefined);
        if (!body && !pathname.endsWith('/') && await readFile(path.join(file, 'index.html')).catch(() => undefined)) {
          response.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
          return;
        }
      }
      const status = body ? 200 : 404;
      if (!body) {
        file = path.join(root, '404.html');
        body = await readFile(file);
      }
      response.writeHead(status, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch {
      response.writeHead(400).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` }));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { origin } = await serveExport({ base: process.env.SITE_BASE_PATH || '', port: Number(process.env.PORT || 3000) });
  console.log(`Serving export at ${origin}${process.env.SITE_BASE_PATH || ''}/`);
}
