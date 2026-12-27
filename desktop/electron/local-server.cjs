'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const MIME_TYPES = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
});

function send(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(message);
}

function resolveStaticFile(root, pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\\') || decoded.includes('\0')) return null;
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const candidate = path.resolve(root, relative);
  const fromRoot = path.relative(root, candidate);
  if (!fromRoot || fromRoot === '..' || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot)) return null;
  try {
    const real = fs.realpathSync(candidate);
    const realRelative = path.relative(root, real);
    if (realRelative === '..' || realRelative.startsWith(`..${path.sep}`) || path.isAbsolute(realRelative)) return null;
    if (fs.statSync(real).isFile()) return real;
    if (fs.statSync(real).isDirectory()) {
      const index = path.join(real, 'index.html');
      if (fs.existsSync(index) && fs.statSync(index).isFile()) return fs.realpathSync(index);
    }
  } catch { return null; }
  return null;
}

function startStaticServer({ root, host = '127.0.0.1', originHost = host === '127.0.0.1' ? 'localhost' : host, port = 41739 } = {}) {
  if (typeof root !== 'string' || !root) throw new TypeError('Renderer root is required');
  const resolvedRoot = fs.realpathSync(root);
  if (!fs.statSync(resolvedRoot).isDirectory()) throw new TypeError('Renderer root must be a directory');

  const server = http.createServer((request, response) => {
    const headers = {
      'Cache-Control': request.url === '/' ? 'no-cache' : 'public, max-age=31536000, immutable',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; font-src 'self' data:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-src 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { ...headers, Allow: 'GET, HEAD' });
      return response.end();
    }
    let pathname;
    try { pathname = new URL(request.url, `http://${host}:${port}`).pathname; } catch { return send(response, 400, 'Bad request'); }
    const file = resolveStaticFile(resolvedRoot, pathname);
    if (!file) return send(response, 404, 'Not found');
    const extension = path.extname(file).toLowerCase();
    response.writeHead(200, { ...headers, 'Content-Type': MIME_TYPES[extension] || 'application/octet-stream' });
    if (request.method === 'HEAD') return response.end();
    fs.createReadStream(file).on('error', () => { if (!response.headersSent) send(response, 500, 'Read failed'); else response.destroy(); }).pipe(response);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.removeListener('error', reject);
      const actualPort = server.address().port;
      resolve(Object.freeze({ server, origin: `http://${originHost}:${actualPort}`, close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())) }));
    });
  });
}

module.exports = { resolveStaticFile, startStaticServer };
