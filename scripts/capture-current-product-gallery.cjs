'use strict';

// Captures the actual exported Expo PWA, never the design preview or public
// demo. The browser profile and SQLite-WASM state are temporary and contain
// only the app's deterministic synthetic fixture.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const outputDir = path.join(root, 'docs', 'ui-screenshots');
const edgeCandidates = [
  process.env.HAUSHALTSAPP_EDGE_PATH,
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const edge = edgeCandidates.find(file => fs.existsSync(file));

function safeFile(relative) {
  const resolved = path.resolve(dist, relative);
  return resolved === dist || resolved.startsWith(`${dist}${path.sep}`) ? resolved : null;
}

function contentType(file) {
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  }[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

async function startServer() {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'mobile/dist fehlt; zuerst PWA exportieren');
  const server = http.createServer((request, response) => {
    const requestPath = decodeURIComponent((request.url || '/').split('?')[0]);
    const relative = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
    const file = safeFile(relative);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404, {'content-type': 'text/plain; charset=utf-8'});
      response.end('not found');
      return;
    }
    response.writeHead(200, {
      'cache-control': 'no-store',
      'content-type': contentType(file),
      'cross-origin-embedder-policy': 'credentialless',
      'cross-origin-opener-policy': 'same-origin',
      'cross-origin-resource-policy': 'same-origin',
      'permissions-policy': 'camera=(self), microphone=(self)',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

async function clearBrowserState(page) {
  await page.evaluate(async () => {
    localStorage.clear();
    if (typeof indexedDB?.databases === 'function') {
      for (const database of await indexedDB.databases()) {
        if (database.name) indexedDB.deleteDatabase(database.name);
      }
    }
  });
}

async function waitForApp(page, errors = []) {
  try {
    await page.getByRole('tab', {name: 'Mehr'}).waitFor({state: 'visible', timeout: 15000});
  } catch (error) {
    const state = await page.evaluate(() => ({title: document.title, body: document.body.innerText.slice(0, 1800), tabs: [...document.querySelectorAll('[role="tab"]')].map(tab => tab.innerText || tab.getAttribute('aria-label'))})).catch(() => ({}));
    throw new Error(`Expo-PWA-Navigation nicht geladen: ${JSON.stringify({state, errors})}`, {cause: error});
  }
}

async function clickTab(page, label) {
  const tab = page.getByRole('tab', {name: label});
  try {
    await tab.waitFor({state: 'visible', timeout: 2000});
    await tab.click();
  } catch {
    const visibleLabel = page.getByText(label, {exact: true}).last();
    await visibleLabel.waitFor({state: 'visible', timeout: 5000});
    await visibleLabel.click();
  }
  await page.waitForTimeout(300);
}

async function clickText(page, label) {
  const target = page.getByText(label, {exact: true}).first();
  if (label === 'Darstellung' && !(await target.isVisible())) {
    await page.getByRole('button', {name: 'Kategorien & Einstellungen', exact: true}).click();
  }
  await target.click();
  await page.waitForTimeout(400);
}

async function seedSyntheticFixture(page) {
  await clickTab(page, 'Start');
  await clickText(page, 'Beispielhaushalt öffnen');
  await page.waitForTimeout(900);
  await clickTab(page, 'Start');
  await page.getByText('Synthetik · Mehrmonats-Haushalt', {exact: true}).waitFor({state: 'visible', timeout: 30000});
}

async function setDarkMode(page) {
  await clickTab(page, 'Mehr');
  await clickText(page, 'Darstellung');
  await page.getByText('Dunkel', {exact: true}).click();
  await page.waitForTimeout(500);
}

async function capture(page, name, label, viewport, mode, commit, fixture) {
  await page.setViewportSize(viewport);
  await page.waitForTimeout(250);
  const file = path.join(outputDir, `${name}.png`);
  await page.screenshot({path: file, fullPage: false});
  const bytes = fs.readFileSync(file);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return {name, label, file: path.relative(root, file).replaceAll(path.sep, '/'), platform: 'browser', browser: 'Microsoft Edge', viewport: `${width}x${height}`, fixture, mode, commit, status: 'current-actual-app', sha256: crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase()};
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({chromium} = require('./playwright-loader.cjs')); } catch (error) { throw new Error('Playwright ist nicht installiert.', {cause: error}); }
  fs.mkdirSync(outputDir, {recursive: true});
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-product-gallery-'));
  const browser = await chromium.launch({executablePath: edge, headless: true});
  const context = await browser.newContext({locale: 'de-DE', colorScheme: 'light', viewport: {width: 1440, height: 1100}, serviceWorkers: 'block'});
  const page = await context.newPage();
  const dialogs = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.accept(); });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const commit = process.env.GIT_COMMIT || 'working-tree';
  const fixture = 'synthetic-multimonth-household-v1';
  const screenshots = [];
  try {
    const base = `http://127.0.0.1:${port}/`;
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await clearBrowserState(page);
    await page.reload({waitUntil: 'domcontentloaded'});
    await waitForApp(page, errors);
    await seedSyntheticFixture(page);

    const desktop = {width: 1440, height: 1100};
    const smartphone = {width: 390, height: 844};
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-overview-desktop-light', 'Aktuelle echte Expo-PWA · Desktop · Startseite', desktop, 'light', commit, fixture));
    await clickTab(page, 'Finanzen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-finances-desktop-light', 'Aktuelle echte Expo-PWA · Desktop · Finanzen', desktop, 'light', commit, fixture));
    await clickTab(page, 'Erfassen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-capture-desktop-light', 'Aktuelle echte Expo-PWA · Desktop · Erfassung', desktop, 'light', commit, fixture));
    await clickTab(page, 'Planung');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-planning-desktop-light', 'Aktuelle echte Expo-PWA · Desktop · Planung', desktop, 'light', commit, fixture));
    await clickTab(page, 'Mehr');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-more-desktop-light', 'Aktuelle echte Expo-PWA · Desktop · Mehr', desktop, 'light', commit, fixture));
    await clickText(page, 'Darstellung');
    await page.getByText('Dunkel', {exact: true}).click();
    await page.waitForTimeout(500);
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-settings-desktop-dark', 'Aktuelle echte Expo-PWA · Desktop · Darstellung dunkel', desktop, 'dark', commit, fixture));
    await clickTab(page, 'Start');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-overview-desktop-dark', 'Aktuelle echte Expo-PWA · Desktop · Startseite dunkel', desktop, 'dark', commit, fixture));
    await page.setViewportSize(smartphone);
    await page.waitForTimeout(300);
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-overview-mobile-dark', 'Aktuelle echte Expo-PWA · Smartphone · Startseite dunkel', smartphone, 'dark', commit, fixture));
    await clickTab(page, 'Erfassen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-capture-mobile-dark', 'Aktuelle echte Expo-PWA · Smartphone · Erfassung dunkel', smartphone, 'dark', commit, fixture));
    await clickTab(page, 'Planung');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-planning-mobile-dark', 'Aktuelle echte Expo-PWA · Smartphone · Planung dunkel', smartphone, 'dark', commit, fixture));
    await clickTab(page, 'Finanzen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-finances-mobile-dark', 'Aktuelle echte Expo-PWA · Smartphone · Finanzen dunkel', smartphone, 'dark', commit, fixture));
    await clickTab(page, 'Mehr');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-more-mobile-dark', 'Aktuelle echte Expo-PWA · Smartphone · Mehr dunkel', smartphone, 'dark', commit, fixture));
    await page.setViewportSize(desktop);
    await page.waitForTimeout(300);
    await clickTab(page, 'Mehr');
    await clickText(page, 'Darstellung');
    await page.getByRole('button', {name: 'Hell', exact: true}).click();
    await page.waitForTimeout(500);
    await clickTab(page, 'Start');
    await page.setViewportSize(smartphone);
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-overview-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Startseite', smartphone, 'light', commit, fixture));
    await clickTab(page, 'Finanzen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-finances-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Finanzen', smartphone, 'light', commit, fixture));
    await clickTab(page, 'Erfassen');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-capture-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Erfassung', smartphone, 'light', commit, fixture));
    await clickTab(page, 'Planung');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-planning-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Planung', smartphone, 'light', commit, fixture));
    await clickTab(page, 'Mehr');
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-more-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Mehr', smartphone, 'light', commit, fixture));
    await clickTab(page, 'Planung');
    await page.getByRole('button', {name: 'Planungsdetails anzeigen', exact: true}).click();
    await page.getByRole('button', {name: 'Planungsdetails ausblenden', exact: true}).waitFor({state: 'visible'});
    screenshots.push(await capture(page, 'product-app-current-2026-12-02-planning-details-open-mobile-light', 'Aktuelle echte Expo-PWA · Smartphone · Planungsdetails geöffnet', smartphone, 'light', commit, fixture));

    assert.deepEqual(errors, [], `Browserfehler: ${errors.join(' | ')}`);
    const manifest = {schema: 'haushaltsapp.current-product-gallery.v1', generatedAt: new Date().toISOString(), source: 'mobile/dist actual Expo PWA', fixture, commit, browser: 'Microsoft Edge', ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows', screenshots};
    fs.writeFileSync(path.join(outputDir, 'current-product-gallery-2026-12-02.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    const figures = screenshots.map(item => `<figure><img src="${path.basename(item.file)}" alt="${item.label}"><figcaption>${item.label}</figcaption><small>${item.viewport} · ${item.mode} · ${item.fixture} · ${item.commit}</small></figure>`).join('');
    fs.writeFileSync(path.join(outputDir, 'current-product-gallery-2026-12-02.html'), `<!doctype html><html lang="de-AT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Haushaltsapp · aktuelle Produktgalerie</title><style>body{font:15px system-ui,sans-serif;margin:0;padding:24px;background:#f4f7f7;color:#17343a}main{max-width:1480px;margin:auto}h1{margin-top:0}.note{background:#fff3cf;padding:14px;border-radius:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}figure{background:white;padding:12px;border-radius:14px;box-shadow:0 3px 14px #17343a18;margin:0}img{display:block;width:100%;height:auto;border:1px solid #d8e1e2;border-radius:10px}figcaption{padding-top:10px;font-weight:650}small{display:block;color:#647a7d;margin-top:5px;word-break:break-word}</style><main><h1>Haushaltsapp · aktuelle echte Produktgalerie</h1><p class="note">Nur die aktuelle Expo-PWA mit synthetischer Fixture <code>${fixture}</code>. iOS unter Windows: NOT_RUN.</p><section class="grid">${figures}</section></main></html>`, 'utf8');
    console.log(JSON.stringify({schema: manifest.schema, screenshots: screenshots.length, dialogs: dialogs.length, errors: errors.length, fixture, commit}, null, 2));
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, {recursive: true, force: true});
  }
}

main().catch(error => { console.error(`FAIL current-product-gallery: ${error.message}`); process.exitCode = 1; });
