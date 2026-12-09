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
const reportDate = process.env.PWA_REPORT_DATE || '2026-12-03';
const output = path.join(root, 'docs', 'ui-screenshots', `current-pwa-install-update-${reportDate}.json`);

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

function startServer(workerSource, getWorkerVersion) {
  const requestedPaths = [];
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/service-worker.js') {
      const body = workerSource.replace(
        /const VERSION = '[^']+';/,
        `const VERSION = '${getWorkerVersion()}';`,
      );
      response.writeHead(200, {
        'cache-control': 'no-store',
        'content-type': 'text/javascript; charset=utf-8',
        'x-content-type-options': 'nosniff',
      });
      response.end(body);
      return;
    }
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
    server.requestedPaths = requestedPaths;
    server.listen(0, 'localhost', () => resolve(server));
  });
}

async function main() {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'mobile/dist fehlt; zuerst PWA exportieren');
  const edge = findEdge();
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try {
    ({chromium} = require('./playwright-loader.cjs'));
  } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', {cause: error});
  }

  const worker = fs.readFileSync(path.join(dist, 'service-worker.js'), 'utf8');
  const version = worker.match(/const VERSION = '([^']+)'/)?.[1];
  const allowlistSource = worker.match(/const ASSET_ALLOWLIST = new Set\((\[[\s\S]*?\])\);/);
  assert.ok(version && allowlistSource, 'Version oder PWA-Allowlist fehlt');
  const allowlist = new Set(JSON.parse(allowlistSource[1]));
  let servedVersion = version;
  const rotatedVersion = 'haushaltsplaner-pwa-1111111111111111';
  const server = await startServer(worker, () => servedVersion);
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
    servedVersion = rotatedVersion;
    const updateActivated = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const activation = new Promise(resolve => {
        let finished = false;
        const finish = value => {
          if (finished) return;
          finished = true;
          clearInterval(timer);
          resolve(value);
        };
        const timer = setInterval(() => {
          if (!registration.installing && !registration.waiting && registration.active?.state === 'activated') finish(true);
        }, 50);
        navigator.serviceWorker.addEventListener('controllerchange', () => finish(true), {once: true});
        setTimeout(() => finish(false), 30000);
      });
      await registration.update();
      return activation;
    });
    assert.equal(updateActivated, true, 'Service-Worker-Versionrotation wurde nicht aktiviert');
    await page.waitForFunction(({oldCache, newCache}) => Promise.all([
      caches.keys(),
      navigator.serviceWorker.ready,
    ]).then(([keys, registration]) => keys.includes(newCache) && !keys.includes(oldCache) && !registration.installing && !registration.waiting && registration.active?.state === 'activated'), {
      oldCache: `${version}-shell`,
      newCache: `${rotatedVersion}-shell`,
    }, {timeout: 30000});
    await page.waitForTimeout(1000);
    const rotatedState = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const cacheNames = await caches.keys();
      const entries = [];
      for (const name of cacheNames) {
        for (const request of await (await caches.open(name)).keys()) entries.push({name, url: request.url});
      }
      return {scriptUrl: registration.active?.scriptURL || '', cacheNames, entries};
    });
    const registrationState = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return {
        active: registration?.active?.state || null,
        activeScript: registration?.active?.scriptURL || null,
        installing: registration?.installing?.state || null,
        installingScript: registration?.installing?.scriptURL || null,
        waiting: registration?.waiting?.state || null,
        controller: Boolean(navigator.serviceWorker.controller),
      };
    });
    assert.ok(rotatedState.cacheNames.includes(`${rotatedVersion}-shell`), `Rotierter PWA-Shell-Cache fehlt: ${rotatedState.cacheNames.join(', ')}`);
    assert.ok(!rotatedState.cacheNames.includes(`${version}-shell`), `Alter PWA-Shell-Cache wurde nicht entfernt: ${rotatedState.cacheNames.join(', ')}; worker=${JSON.stringify(registrationState)}; requests=${server.requestedPaths.join(',')}`);
    assert.match(rotatedState.scriptUrl, /\/service-worker\.js$/);
    for (const entry of rotatedState.entries) {
      const relative = new URL(entry.url).pathname.replace(/^\/+/, '');
      assert.ok(allowlist.has(relative), `Nicht erlaubtes rotiertes PWA-Asset im Cache: ${relative}`);
      assert.doesNotMatch(relative, /(?:backup|session|token|authorization)/i);
    }
    const cachedAssets = [...new Set(rotatedState.entries.map(entry => new URL(entry.url).pathname.replace(/^\/+/, '')))].sort();
    const report = {
      schema: 'haushaltsapp.current-pwa-install-update.v2',
      generatedAt: new Date().toISOString(),
      source: 'mobile/dist actual Expo PWA',
      commit: process.env.GIT_COMMIT || execFileSync('git', ['rev-parse', '--short', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
      fixture: 'synthetic-pwa-shell-v1',
      browser: 'Microsoft Edge',
      viewport: '1280x900',
      serviceWorkerVersion: version,
      rotatedServiceWorkerVersion: rotatedVersion,
      scope: state.scope,
      activeServiceWorker: true,
      reloadVerified: true,
      rotationVerified: true,
      oldCacheRemoved: !rotatedState.cacheNames.includes(`${version}-shell`),
      initialCacheNames: state.cacheNames,
      cacheNames: rotatedState.cacheNames,
      cachedAssets,
      browserErrors: errors,
      ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
    };
    fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(JSON.stringify({tests: 3, pass: 3, fail: 0, version, rotatedVersion, cachedEntries: rotatedState.entries.length, output: path.relative(root, output)}));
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
