// HearthLedger — tiny static file server for local development only.
// Serves app/ at http://localhost:8080 (use --port for another port).
// Node 22 standard library only; nothing here ships in the entry.

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./app', import.meta.url)));

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function portFromArgs(): number {
  const flag = process.argv.indexOf('--port');
  if (flag >= 0 && process.argv[flag + 1]) {
    const parsed = Number.parseInt(process.argv[flag + 1], 10);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) return parsed;
  }
  return 8080;
}

const server = createServer((req, res) => {
  const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const safePath = normalize(join(root, rawPath === '/' ? 'index.html' : rawPath));
  if (!safePath.startsWith(root) || !existsSync(safePath) || !statSync(safePath).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found\n');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(safePath)] || 'application/octet-stream' });
  createReadStream(safePath).pipe(res);
});

const port = portFromArgs();
server.listen(port, () => {
  process.stdout.write(`HearthLedger dev server: http://localhost:${port}/\n`);
});
