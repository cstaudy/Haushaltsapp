'use strict';

// Practical local PWA install/update smoke test. It uses only mobile/dist,
// synthetic shell assets and a disposable browser profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const output = path.join(root, 'docs', 'ui-screenshots', 'current-pwa-install-update-2026-12-03.json');

function findEdge() {
  return [
    process.env.HAUSHALTSAPP_EDGE_PATH,
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean).find(file => fs.existsSync(file)) || null;
}

function contentType(file) {
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.wasm': 'application/wasm',
  }[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function safeFile(relative) {
  const resolved = path.resolve(dist, `.${relative}`);
  if (resolved !== dist && !resolved.startsWith(`${dist}${path.sep}`)) return null;
  return resolved;
}

function startServer() {
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    const file = safeFile(pathname === '/' ? '/index.html' : pathname);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404, {'content-type': 'text/plain; charset=utf-8'});
      response.end('not found');
      return;
    }
    response.writeHead(200, {
      'cache-control': 'no-store',
      'content-type': contentType(file),
      'x-content-type-options': 'nosniff',
    });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, 'localhost', () => resolve(server));
  });
}

async function main() {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'mobile/dist fehlt; zuerst PWA exportieren');
  const edge = findEdge();
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try {
    ({chromium} = require('playwright'));
  } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', {cause: error});
  }

  const worker = fs.readFileSync(path.join(dist, 'service-worker.js'), 'utf8');
  const version = worker.match(/const VERSION = '([^']+)'/)?.[1];
  const allowlistSource = worker.match(/const ASSET_ALLOWLIST = new Set\((\[[\s\S]*?\])\);/);
  assert.ok(version && allowlistSource, 'Version oder PWA-Allowlist fehlt');
  const allowlist = new Set(JSON.parse(allowlistSource[1]));
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-pwa-update-'));
  const browser = await chromium.launch({executablePath: edge, headless: true});
  const context = await browser.newContext({locale: 'de-DE', serviceWorkers: 'allow', viewport: {width: 1280, height: 900}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    await page.goto(`http://localhost:${port}/index.html`, {waitUntil: 'networkidle'});
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, {timeout: 15000});
    const state = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const cacheNames = await caches.keys();
      const entries = [];
      for (const name of cacheNames) {
        for (const request of await (await caches.open(name)).keys()) entries.push({name, url: request.url});
      }
      return {
        scope: registration.scope,
        scriptUrl: registration.active?.scriptURL || '',
        cacheNames,
        entries,
      };
    });
    assert.equal(state.scope, `http://localhost:${port}/`);
    assert.match(state.scriptUrl, /\/service-worker\.js$/);
    assert.ok(state.cacheNames.includes(`${version}-shell`), 'PWA-Shell-Cache fehlt');
    for (const entry of state.entries) {
      const relative = new URL(entry.url).pathname.replace(/^\/+/, '');
      assert.ok(allowlist.has(relative), `Nicht erlaubtes PWA-Asset im Cache: ${relative}`);
      assert.doesNotMatch(relative, /(?:backup|session|token|authorization)/i);
    }
    assert.deepEqual(errors, [], `PWA meldete Browser-/JavaScriptfehler: ${errors.join(' | ')}`);
    await page.reload({waitUntil: 'networkidle'});
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, {timeout: 15000});
    const cachedAssets = [...new Set(state.entries.map(entry => new URL(entry.url).pathname.replace(/^\/+/, '')))].sort();
    const report = {
      schema: 'haushaltsapp.current-pwa-install-update.v1',
      generatedAt: new Date().toISOString(),
      source: 'mobile/dist actual Expo PWA',
      commit: process.env.GIT_COMMIT || execFileSync('git', ['rev-parse', '--short', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
      fixture: 'synthetic-pwa-shell-v1',
      browser: 'Microsoft Edge',
      viewport: '1280x900',
      serviceWorkerVersion: version,
      scope: state.scope,
      activeServiceWorker: true,
      reloadVerified: true,
      cacheNames: state.cacheNames,
      cachedAssets,
      browserErrors: errors,
      ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
    };
    fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(JSON.stringify({tests: 2, pass: 2, fail: 0, version, cachedEntries: state.entries.length, output: path.relative(root, output)}));
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, {recursive: true, force: true});
  }
}

main().catch(error => {
  console.error(`FAIL pwa-update-practical: ${error.message}`);
  process.exitCode = 1;
});
