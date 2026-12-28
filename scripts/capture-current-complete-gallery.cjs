'use strict';

// Captures the current exported Expo PWA. The browser profile is temporary and
// is seeded only with the deterministic synthetic fixture.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const outputDir = path.join(root, 'docs', 'ui-screenshots');
const galleryDate = process.env.GALLERY_DATE || '2026-12-03';
const edgeCandidates = [
  process.env.HAUSHALTSAPP_EDGE_PATH,
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const edge = edgeCandidates.find(file => fs.existsSync(file));

const fixture = 'synthetic-multimonth-household-v1';
const desktop = {width: 1440, height: 1100};
const smartphone = {width: 390, height: 844};

const routes = [
  {id: 'overview', kind: 'tab', label: 'Start', title: 'Startseite'},
  {id: 'finances', kind: 'tab', label: 'Finanzen', title: 'Finanzen'},
  {id: 'entry', kind: 'tab', label: 'Erfassen', title: 'Buchung erfassen'},
  {id: 'planning', kind: 'tab', label: 'Planung', title: 'Planung'},
  {id: 'more', kind: 'tab', label: 'Mehr', title: 'Organisation'},
  {id: 'shared', kind: 'finance-button', label: 'Gemeinsamer Haushalt', title: 'Gemeinsamer Haushalt'},
  {id: 'journal', kind: 'finance-menu', label: 'Buchungsjournal', title: 'Buchungsjournal'},
  {id: 'analysis', kind: 'finance-menu', label: 'Ausgabenanalyse', title: 'Ausgabenanalyse'},
  {id: 'budgets', kind: 'planning-menu', label: 'Budgets', title: 'Budgets'},
  {id: 'accounts', kind: 'finance-menu', label: 'Konten', title: 'Konten'},
  {id: 'fixed', kind: 'planning-menu', label: 'Fixkosten & Abos', title: 'Fixkosten & Abos'},
  {id: 'savings', kind: 'planning-menu', label: 'Sparziele', title: 'Sparziele'},
  {id: 'loans', kind: 'planning-menu', label: 'Kredite', title: 'Kredite'},
  {id: 'setup', kind: 'finance-menu', label: 'Finanzen einrichten', title: 'Finanzen einrichten'},
  {id: 'shopping', kind: 'planning-menu', label: 'Einkaufsliste', title: 'Einkaufsliste'},
  {id: 'jointplan', kind: 'planning-menu', label: 'Gemeinsamer Plan', title: 'Gemeinsame Planung'},
  {id: 'vehicles', kind: 'planning-menu', label: 'Fahrzeuge', title: 'Fahrzeugplanung'},
  {id: 'family', kind: 'planning-menu', label: 'Familie', title: 'Familienkostenplanung'},
  {id: 'categories', kind: 'org-menu', label: 'Kategorien', title: 'Kategorien'},
  {id: 'documents', kind: 'org-menu', label: 'Belegarchiv', title: 'Belegarchiv'},
  {id: 'modules', kind: 'org-menu', label: 'Startseite', title: 'Startseite anpassen'},
  {id: 'settings', kind: 'org-menu', label: 'Darstellung', title: 'Darstellung'},
  {id: 'home-modules', kind: 'org-menu', label: 'Startseite', title: 'Startseite anpassen'},
];;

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
    // Chromium requests the conventional favicon even when the Expo export
    // does not emit one. Treat that optional request as an empty successful
    // response so the gallery's fail-closed error check covers app resources,
    // not an absent browser decoration.
    if (requestPath === '/favicon.ico') {
      response.writeHead(204);
      response.end();
      return;
    }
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

async function waitForApp(page) {
  await page.getByRole('tab', {name: 'Mehr'}).waitFor({state: 'visible', timeout: 30000});
}

async function clickTab(page, label) {
  await page.getByRole('tab', {name: label}).click();
  await page.waitForTimeout(300);
}

async function clickMenu(page, label) {
  const target = page.getByRole('button', {name: label, exact: true}).first();
  const groupByLabel = {
    'Buchungsjournal': 'Buchungen & Auswertungen', 'Ausgabenanalyse': 'Buchungen & Auswertungen',
    'Konten': 'Konten verwalten', 'Finanzen einrichten': 'Konten verwalten',
    'Budgets': 'Budget & Rücklagen', 'Fixkosten & Abos': 'Budget & Rücklagen', 'Sparziele': 'Budget & Rücklagen', 'Kredite': 'Budget & Rücklagen',
    'Einkaufsliste': 'Alltag planen', 'Gemeinsamer Plan': 'Alltag planen', 'Fahrzeuge': 'Alltag planen', 'Familie': 'Alltag planen',
    'Belegarchiv': 'Organisation', 'Kategorien': 'Kategorien & Ansicht', 'Startseite': 'Kategorien & Ansicht', 'Darstellung': 'Kategorien & Ansicht',
  }[label];
  if (!(await target.isVisible()) && groupByLabel) await page.getByRole('button', {name: groupByLabel, exact: true}).click();
  await target.click(); await page.waitForTimeout(500);
}

async function seedSyntheticFixture(page) {
  await clickTab(page, 'Start');
  await clickMenu(page, 'Beispielhaushalt öffnen');
  await page.waitForTimeout(900);
  await clickTab(page, 'Start');
  await page.getByText('€ 1.200,00', {exact: true}).first().waitFor({state: 'visible', timeout: 30000});
}

async function setAppearance(page, mode) {
  await clickTab(page, 'Mehr');
  await clickMenu(page, 'Darstellung');
  await page.getByRole('button', {name: mode === 'dark' ? 'Dunkel' : 'Hell', exact: true}).click();
  await page.waitForTimeout(500);
}

async function openRoute(page, route) {
  await clickTab(page, 'Finanzen');
  await page.getByTestId('scope-private').click();
  if (route.kind === 'tab') return clickTab(page, route.label);
  if (route.kind === 'finance-button') { await clickTab(page, 'Finanzen'); await page.getByTestId('scope-shared').click(); return; }
  if (route.kind === 'finance-menu') { await clickTab(page, 'Finanzen'); return clickMenu(page, route.label); }
  if (route.kind === 'planning-menu') { await clickTab(page, 'Planung'); return clickMenu(page, route.label); }
  if (route.kind === 'org-menu') { await clickTab(page, 'Mehr'); return clickMenu(page, route.label); }
  if (route.kind === 'home-modules') { await clickTab(page, 'Start'); return clickMenu(page, route.label); }
  throw new Error(`Unbekannter Galerieweg: ${route.kind}`);
}

async function returnToMore(page, route) {
  if (['modules', 'home-modules'].includes(route.id)) { await page.getByRole('button', {name: /Zur/}).click(); return; }
  const tab = route.kind === 'finance-menu' || route.kind === 'finance-button' ? 'Finanzen' : route.kind === 'planning-menu' ? 'Planung' : 'Mehr';
  await clickTab(page, tab);
}

async function assertViewportLayout(page, route, mode, viewport) {
  const result = await page.evaluate(() => {
    const visible = element => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(box.width) > 0 && Number(box.height) > 0;
    };
    const viewportWidth = window.innerWidth;
    const horizontalOverflow = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0) > viewportWidth + 1;
    const outOfViewport = [];
    const clippedText = [];
    for (const element of document.querySelectorAll('body *')) {
      if (!visible(element)) continue;
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (box.left < -1 || box.right > viewportWidth + 1) {
        const position = style.position;
        if (position !== 'absolute' || (box.right > viewportWidth + 1 && box.left >= -1)) {
          outOfViewport.push({tag: element.tagName.toLowerCase(), text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100), left: Math.round(box.left), right: Math.round(box.right)});
        }
      }
      const isTextClipped = style.textOverflow === 'ellipsis' || style.webkitLineClamp !== 'none';
      if (isTextClipped && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)) {
        clippedText.push({tag: element.tagName.toLowerCase(), text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100), scrollWidth: element.scrollWidth, clientWidth: element.clientWidth, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight});
      }
    }
    return {horizontalOverflow, outOfViewport, clippedText};
  });
  assert.equal(result.horizontalOverflow, false, `${route.id}/${mode}/${viewport.width}x${viewport.height}: horizontales Überlaufen`);
  assert.deepEqual(result.outOfViewport, [], `${route.id}/${mode}/${viewport.width}x${viewport.height}: sichtbares Element außerhalb des Viewports ${JSON.stringify(result.outOfViewport)}`);
  assert.deepEqual(result.clippedText, [], `${route.id}/${mode}/${viewport.width}x${viewport.height}: explizit abgeschnittener Text ${JSON.stringify(result.clippedText)}`);
}

async function capture(page, route, mode, viewport, commit) {
  await page.setViewportSize(viewport);
  await page.waitForTimeout(250);
  await assertViewportLayout(page, route, mode, viewport);
  const name = `product-app-complete-${galleryDate}-${route.id}-${mode}-${viewport.width}x${viewport.height}`;
  const file = path.join(outputDir, `${name}.png`);
  await page.screenshot({path: file, fullPage: false});
  const bytes = fs.readFileSync(file);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return {
    name,
    route: route.id,
    title: route.title,
    label: `Aktuelle echte Expo-PWA · ${route.title} · ${mode} · ${width}x${height}`,
    file: path.relative(root, file).replaceAll(path.sep, '/'),
    platform: 'browser',
    browser: 'Microsoft Edge',
    viewport: `${width}x${height}`,
    viewportClass: viewport.width <= 500 ? 'mobile-web' : 'desktop-web',
    fixture,
    mode,
    commit,
    status: 'current-actual-app',
    sha256: crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase(),
  };
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({chromium} = require('./playwright-loader.cjs')); } catch (error) { throw new Error('Playwright ist nicht installiert.', {cause: error}); }
  fs.mkdirSync(outputDir, {recursive: true});
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-complete-gallery-'));
  const browser = await chromium.launch({executablePath: edge, headless: true});
  const context = await browser.newContext({locale: 'de-DE', colorScheme: 'light', viewport: desktop, serviceWorkers: 'block'});
  const page = await context.newPage();
  const dialogs = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.accept(); });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => {
    if (message.type() === 'error') {
      const location = message.location?.().url || '';
      errors.push(`${message.text()}${location ? ` [${location}]` : ''}`);
    }
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`);
  });
  const commit = process.env.GIT_COMMIT || 'working-tree';
  const screenshots = [];
  try {
    const base = `http://127.0.0.1:${port}/`;
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await clearBrowserState(page);
    await page.reload({waitUntil: 'domcontentloaded'});
    await waitForApp(page);
    await seedSyntheticFixture(page);

    for (const mode of ['light', 'dark']) {
      await setAppearance(page, mode);
      for (const route of routes) {
        await openRoute(page, route);
        screenshots.push(await capture(page, route, mode, desktop, commit));
        await returnToMore(page, route);
      }
    }

    const mobileRoutes = process.env.FULL_MOBILE === '1' ? routes : routes.filter(item => ['overview', 'planning', 'more', 'entry', 'documents', 'settings'].includes(item.id));
    for (const mode of (process.env.FULL_MOBILE === '1' ? ['light', 'dark'] : ['light'])) {
      await setAppearance(page, mode);
      for (const route of mobileRoutes) {
        await openRoute(page, route);
        screenshots.push(await capture(page, route, mode, process.env.FULL_MOBILE === '1' ? {width: 360, height: 780} : smartphone, commit));
        await returnToMore(page, route);
      }
      if (mode === 'light') {
        const planningRoute = {id: 'planning', kind: 'tab', label: 'Planung', title: 'Planung'};
        await openRoute(page, planningRoute);
        await page.getByRole('button', {name: 'Planungsfunktionen anzeigen', exact: true}).click();
        await page.getByRole('button', {name: 'Planungsfunktionen schließen', exact: true}).waitFor({state: 'visible'});
        await page.evaluate(() => window.scrollTo(0, 0));
        screenshots.push(await capture(page, {...planningRoute, id: 'planning-details', title: 'Weitere Planungsfunktionen'}, 'light', process.env.FULL_MOBILE === '1' ? {width: 360, height: 780} : smartphone, commit));
        await returnToMore(page, planningRoute);
      }
    }

    const expectedScreenshotCount = 47 + mobileRoutes.length * (process.env.FULL_MOBILE === '1' ? 2 : 1);
    assert.equal(screenshots.length, expectedScreenshotCount, `Vollständige Galerie muss ${expectedScreenshotCount} Aufnahmen enthalten`);
    assert.deepEqual(errors, [], `Browserfehler: ${errors.join(' | ')}`);
    const manifest = {
      schema: 'haushaltsapp.current-complete-product-gallery.v1',
      generatedAt: new Date().toISOString(),
      source: 'mobile/dist actual Expo PWA',
      fixture,
      commit,
      browser: 'Microsoft Edge',
      coverage: {
        desktop: '23 routes × light/dark',
        mobileWeb: process.env.FULL_MOBILE === '1' ? `${mobileRoutes.length} routes at 360x780, light and dark plus expanded planning` : '6 representative routes at 390x844, light plus expanded planning',
        iosNative: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
        nativeAndroid: 'Documented separately in actual-app-gallery-2026-11-30.html and native two-AVD evidence',
      },
      screenshots,
    };
    const manifestFile = path.join(outputDir, `current-complete-product-gallery-${galleryDate}.json`);
    const htmlFile = path.join(outputDir, `current-complete-product-gallery-${galleryDate}.html`);
    fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    const figures = screenshots.map(item => `<figure><img src="${path.basename(item.file)}" alt="${item.label}"><figcaption>${item.label}</figcaption><small>${item.fixture} · ${item.commit} · ${item.route}</small></figure>`).join('');
    fs.writeFileSync(htmlFile, `<!doctype html><html lang="de-AT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Haushaltsapp · vollständige aktuelle Produktgalerie</title><style>body{font:15px system-ui,sans-serif;margin:0;padding:24px;background:#f4f7f7;color:#17343a}main{max-width:1480px;margin:auto}h1{margin-top:0}.note{background:#fff3cf;padding:14px;border-radius:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}figure{background:white;padding:12px;border-radius:14px;box-shadow:0 3px 14px #17343a18;margin:0}img{display:block;width:100%;height:auto;border:1px solid #d8e1e2;border-radius:10px}figcaption{padding-top:10px;font-weight:650}small{display:block;color:#647a7d;margin-top:5px;word-break:break-word}</style><main><h1>Haushaltsapp · vollständige aktuelle echte Produktgalerie</h1><p class="note">23 erreichbare App-Routen im Desktop-Hell-/Dunkelmodus plus sechs mobile Webansichten und eine geöffnete Planungsansicht. Nur synthetische Fixture <code>${fixture}</code>. iOS nativ: NOT_RUN.</p><section class="grid">${figures}</section></main></html>`, 'utf8');
    console.log(JSON.stringify({schema: manifest.schema, screenshots: screenshots.length, dialogs: dialogs.length, errors: errors.length, fixture, commit, manifest: path.relative(root, manifestFile)}, null, 2));
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, {recursive: true, force: true});
  }
}

main().catch(error => { console.error(`FAIL current-complete-product-gallery: ${error.message}`); process.exitCode = 1; });
