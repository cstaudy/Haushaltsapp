'use strict';

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const { URL } = require('node:url');

const root = path.resolve(process.env.PWA_DIST || path.join(__dirname, '..', 'mobile', 'dist'));
const host = process.env.PWA_TEST_HOST || '127.0.0.1';
const port = Number(process.env.PWA_TEST_PORT || 8443);
const pfxFile = process.env.PWA_TLS_PFX;
const passphrase = process.env.PWA_TLS_PASSPHRASE;
if (!pfxFile || !passphrase) throw new Error('PWA_TLS_PFX und PWA_TLS_PASSPHRASE müssen nur prozessgebunden gesetzt werden.');
if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error(`PWA-Export fehlt: ${root}`);
if (!fs.existsSync(pfxFile)) throw new Error(`TLS-PFX fehlt: ${pfxFile}`);

const fixed = new Set(['index.html', 'manifest.webmanifest', 'service-worker.js', 'pwa-bootstrap.js', 'icon.svg', 'apple-touch-icon.png', 'metadata.json']);
const assetAllowlist = new Set(fixed);
function walkFiles(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(prefix, entry.name);
    return entry.isDirectory() ? walkFiles(path.join(directory, entry.name), relative) : [relative];
  });
}
for (const directory of ['_expo/static/js/web', 'assets']) {
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) continue;
  for (const file of walkFiles(absolute)) assetAllowlist.add(path.posix.join(directory, file));
}

const types = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png'
});

function safeRelativePath(requestUrl) {
  const url = new URL(requestUrl, `https://${host}:${port}`);
  if (url.pathname === '/' || url.pathname === '/index.html') return 'index.html';
  const relative = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  if (relative.includes('\\') || relative.split('/').includes('..')) return null;
  return relative;
}

const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self)',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

const server = https.createServer({ pfx: fs.readFileSync(pfxFile), passphrase }, (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405, headers); response.end(); return; }
  const relative = safeRelativePath(request.url || '/');
  if (relative === '__healthz') { response.writeHead(200, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify({ ok: true, host, port, assetCount: assetAllowlist.size })); return; }
  if (!relative || !assetAllowlist.has(relative)) { response.writeHead(404, headers); response.end('Not found'); return; }
  const file = path.resolve(root, relative);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) { response.writeHead(404, headers); response.end('Not found'); return; }
  response.writeHead(200, { ...headers, 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (request.method === 'HEAD') { response.end(); return; }
  fs.createReadStream(file).on('error', () => response.destroy()).pipe(response);
});
server.on('error', error => { console.error(`PWA host error: ${error.message}`); process.exitCode = 1; });
server.listen(port, host, () => console.log(`PWA test host listening at https://${host}:${port}/`));
process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
