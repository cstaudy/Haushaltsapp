'use strict';

// Local-only capture of the design comparison. No user profile, backend,
// network service or project credential is used. All data is embedded in the
// preview fixture and is explicitly synthetic.
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');
const previewRoot = path.join(root, 'docs', 'design-preview');
const outputRoot = path.join(previewRoot, 'screenshots');

function safeFile(relative) {
  const base = path.resolve(previewRoot);
  const candidate = path.resolve(base, relative);
  return candidate === base || candidate.startsWith(base + path.sep) ? candidate : null;
}

function startServer() {
  const server = http.createServer((request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      const relative = decodeURIComponent(url.pathname.slice(1) || 'index.html');
      const file = safeFile(relative);
      if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end('not found'); return; }
      const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
      response.writeHead(200, { 'cache-control': 'no-store', 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
      fs.createReadStream(file).pipe(response);
    } catch { response.writeHead(400); response.end('bad request'); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}

function findEdge() {
  return [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean).find(file => fs.existsSync(file));
}

async function main() {
  const edge = findEdge();
  if (!edge) throw new Error('Microsoft Edge wurde nicht gefunden');
  const { chromium } = require('playwright');
  fs.mkdirSync(outputRoot, { recursive: true });
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-design-preview-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: edge, headless: true, locale: 'de-DE', serviceWorkers: 'block' });
  const screenshots = [];
  try {
    for (const theme of ['light', 'dark']) {
      for (const variant of ['a', 'b', 'c']) {
        const page = await context.newPage({ viewport: theme === 'light' ? { width: 1440, height: 1000 } : { width: 390, height: 844 }, colorScheme: theme });
        await page.goto(`http://127.0.0.1:${port}/index.html?variant=${variant}&theme=${theme}`, { waitUntil: 'domcontentloaded' });
        await page.locator('[data-testid="nav-overview"]').waitFor();
        const name = `variant-${variant}-${theme === 'light' ? 'desktop' : 'smartphone'}-${theme}`;
        const file = path.join(outputRoot, `${name}.png`);
        await page.screenshot({ path: file, fullPage: true });
        screenshots.push({ name, variant, theme, viewport: theme === 'light' ? 'desktop' : 'smartphone', file: path.relative(root, file).replace(/\\/g, '/') });
        await page.close();
      }
    }
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
  const manifest = { generatedAt: new Date().toISOString(), source: 'docs/design-preview/index.html', fixture: 'synthetic-design-v1', commit: process.env.GIT_COMMIT || 'local-working-tree', variants: ['a', 'b', 'c'], screenshots };
  fs.writeFileSync(path.join(previewRoot, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const gallery = `<!doctype html><html lang="de-AT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Designvarianten – Haushaltsapp</title><style>body{font:15px system-ui,sans-serif;margin:0;padding:24px;background:#f4f7f6;color:#17343a}main{max-width:1300px;margin:auto}h1{margin-top:0}.note{background:#fff3cf;padding:14px;border-radius:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:18px}figure{background:#fff;padding:12px;border-radius:14px;box-shadow:0 3px 14px #17343a18;margin:0}img{display:block;width:100%;height:auto;border:1px solid #d8e1e2;border-radius:10px}figcaption{padding-top:10px;font-weight:700}small{display:block;color:#647a7d;font-weight:400;margin-top:5px;word-break:break-word}</style><main><h1>Gerenderte Designvarianten</h1><p class="note">Drei bedienbare Varianten mit identischen synthetischen Finanzdaten. Hellmodus: Desktop · Dunkelmodus: Smartphone. Keine Netzwerkverbindung, keine echten Daten.</p><section class="grid">${screenshots.map(item => `<figure><img src="screenshots/${path.basename(item.file)}" alt="${item.name}"><figcaption>Variante ${item.variant.toUpperCase()} · ${item.viewport} · ${item.theme}</figcaption><small>${item.file}</small></figure>`).join('')}</section></main></html>`;
  fs.writeFileSync(path.join(previewRoot, 'gallery.html'), gallery, 'utf8');
  console.log(`PASS design-preview: ${screenshots.length} Aufnahmen erstellt`);
}

main().catch(error => { console.error(`FAIL design-preview: ${error.message}`); process.exitCode = 1; });
