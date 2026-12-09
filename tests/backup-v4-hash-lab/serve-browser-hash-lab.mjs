import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
const server = createServer((request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    const base = normalize(root);
    const relative = path.replace(/^\/+/, '');
    const file = normalize(join(base, relative));
    if (!file.startsWith(base) || !statSync(file).isFile()) throw Error('not found');
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(response);
  } catch { response.writeHead(404); response.end('not found'); }
});
const port = Number(process.env.PORT || 4179);
server.listen(port, '127.0.0.1', () => console.log(`Backup-v4 browser lab: http://127.0.0.1:${port}/browser-hash-test.html`));
