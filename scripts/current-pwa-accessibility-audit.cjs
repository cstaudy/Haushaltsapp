'use strict';

// Automated accessibility smoke audit for the actual Expo PWA. It uses only a
// temporary browser profile and the deterministic synthetic fixture; it is not
// a substitute for a real screenreader, iOS or Android accessibility service.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const viewportLabel = process.env.PWA_A11Y_VIEWPORT || '390x844';
const viewportMatch = viewportLabel.match(/^(\d{3,4})x(\d{3,4})$/);
if (!viewportMatch) throw new Error('PWA_A11Y_VIEWPORT muss das Format 390x844 haben');
const viewport = { width: Number(viewportMatch[1]), height: Number(viewportMatch[2]) };
const edge = [
  process.env.HAUSHALTSAPP_EDGE_PATH,
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean).find(file => fs.existsSync(file));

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
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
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

async function seedSyntheticFixture(page) {
  await page.getByRole('tab', { name: 'Start' }).click();
  await page.getByText('Beispielhaushalt öffnen', { exact: true }).click();
  await page.getByText('Anna · Privatkonto', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
}

const completeRoutes = [
  {id: 'overview', kind: 'tab', label: 'Start'},
  {id: 'finances', kind: 'tab', label: 'Finanzen'},
  {id: 'capture', kind: 'tab', label: 'Erfassen'},
  {id: 'planning', kind: 'tab', label: 'Planung'},
  {id: 'more', kind: 'tab', label: 'Mehr'},
  {id: 'shared', kind: 'direct', parentTab: 'Finanzen', label: 'Haushalt verwalten'},
  {id: 'journal', kind: 'group', parentTab: 'Finanzen', group: 'Buchungen & Auswertungen', label: 'Buchungsjournal'},
  {id: 'analysis', kind: 'group', parentTab: 'Finanzen', group: 'Buchungen & Auswertungen', label: 'Ausgabenanalyse'},
  {id: 'accounts', kind: 'group', parentTab: 'Finanzen', group: 'Konten verwalten', label: 'Konten'},
  {id: 'setup', kind: 'group', parentTab: 'Finanzen', group: 'Konten verwalten', label: 'Finanzen einrichten'},
  {id: 'guide', kind: 'direct', parentTab: 'Mehr', label: 'Kurzanleitung öffnen'},
  {id: 'lohncheck', kind: 'group', parentTab: 'Mehr', group: 'Organisation', label: 'LohnCheck'},
  {id: 'documents', kind: 'group', parentTab: 'Mehr', group: 'Organisation', label: 'Belegarchiv'},
  {id: 'categories', kind: 'group', parentTab: 'Mehr', group: 'Kategorien & Ansicht', label: 'Kategorien'},
  {id: 'modules', kind: 'group', parentTab: 'Mehr', group: 'Kategorien & Ansicht', label: 'Startseite'},
  {id: 'settings', kind: 'group', parentTab: 'Mehr', group: 'Kategorien & Ansicht', label: 'Darstellung'},
  {id: 'budgets', kind: 'group', parentTab: 'Planung', group: 'Budget & Rücklagen', label: 'Budgets'},
  {id: 'fixed', kind: 'group', parentTab: 'Planung', group: 'Budget & Rücklagen', label: 'Fixkosten & Abos'},
  {id: 'loans', kind: 'group', parentTab: 'Planung', group: 'Budget & Rücklagen', label: 'Kredite'},
  {id: 'savings', kind: 'group', parentTab: 'Planung', group: 'Budget & Rücklagen', label: 'Sparziele'},
  {id: 'shopping', kind: 'group', parentTab: 'Planung', group: 'Alltag planen', label: 'Einkaufsliste'},
  {id: 'jointplan', kind: 'group', parentTab: 'Planung', group: 'Alltag planen', label: 'Gemeinsamer Plan'},
  {id: 'vehicles', kind: 'group', parentTab: 'Planung', group: 'Alltag planen', label: 'Fahrzeuge'},
  {id: 'family', kind: 'group', parentTab: 'Planung', group: 'Alltag planen', label: 'Familie'},
];

async function clickTab(page, label) {
  await page.getByRole('tab', {name: label}).click();
  await page.waitForTimeout(300);
}

async function clickMenu(page, label) {
  await page.getByRole('button', {name: label, exact: true}).first().click();
  await page.waitForTimeout(500);
}

async function openCompleteRoute(page, route) {
  if (route.kind === 'tab') return clickTab(page, route.label);
  if (route.kind === 'direct') {
    await clickTab(page, route.parentTab);
    await page.getByRole('button', {name: route.label}).first().click();
    await page.waitForTimeout(500);
    return;
  }
  if (route.kind === 'group') {
    await clickTab(page, route.parentTab);
    await clickMenu(page, route.group);
    return clickMenu(page, route.label);
  }
  throw new Error(`Unbekannter Accessibility-Routenweg: ${route.kind}`);
}

async function returnToMore(page, route) {
  if (route.kind === 'tab') return;
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.getByRole('tab', {name: 'Mehr'}).waitFor({state: 'visible', timeout: 30000});
}

async function auditRoute(page, label, openSettings = false) {
  if (openSettings) {
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Kategorien & Ansicht' }).click();
    await page.getByText('Darstellung', { exact: true }).click();
  }
  const controls = await page.locator('button, a[href], input, textarea, select, [role="button"], [role="tab"], [role="link"], [tabindex]:not([tabindex="-1"])').evaluateAll(elements => {
    const visible = element => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0 && box.height > 0;
    };
    const name = element => String(
      element.getAttribute('aria-label') ||
      element.getAttribute('title') ||
      element.getAttribute('placeholder') ||
      element.textContent ||
      '',
    ).replace(/\s+/g, ' ').trim();
    let id = 0;
    return elements.filter(visible).map(element => {
      const auditId = String(id++);
      element.setAttribute('data-a11y-audit-id', auditId);
      const box = element.getBoundingClientRect();
      return {
        auditId,
        role: element.getAttribute('role') || element.tagName.toLowerCase(),
        name: name(element),
        disabled: element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true',
        width: Math.round(box.width),
        height: Math.round(box.height),
        clipped: (element.scrollWidth > element.clientWidth + 1 && ['hidden', 'clip'].includes(getComputedStyle(element).overflowX)) || (element.scrollHeight > element.clientHeight + 1 && ['hidden', 'clip'].includes(getComputedStyle(element).overflowY)),
      };
    });
  });
  const unnamed = controls.filter(control => !control.name);
  const focusFailures = [];
  for (const control of controls) {
    if (control.disabled) continue;
    const locator = page.locator(`[data-a11y-audit-id="${control.auditId}"]`);
    await locator.focus();
    const focused = await locator.evaluate(element => {
      const active = document.activeElement === element;
      const box = element.getBoundingClientRect();
      return { active, visible: box.width > 0 && box.height > 0 };
    });
    if (!focused.active || !focused.visible) focusFailures.push({ ...control, focused });
  }
  const smallTargets = controls.filter(control => !control.disabled && (control.width < 44 || control.height < 44));
  const clippedControls = controls.filter(control => control.clipped);
  const horizontalOverflow = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  horizontalOverflow.overflow = Math.max(horizontalOverflow.document, horizontalOverflow.body) > horizontalOverflow.viewport + 1;
  return { label, controls: controls.length, disabled: controls.filter(control => control.disabled).length, unnamed, focusFailures, smallTargets, clippedControls, horizontalOverflow };
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({ chromium } = require('./playwright-loader.cjs')); } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', { cause: error });
  }
  const server = await startServer();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-a11y-'));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: edge,
    headless: true,
    locale: 'de-DE',
    colorScheme: process.env.PWA_A11Y_COLOR_SCHEME === 'dark' ? 'dark' : 'light',
    viewport,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('dialog', dialog => dialog.accept());
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    await clearBrowserState(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: 'Mehr' }).waitFor({ state: 'visible', timeout: 30000 });
    await seedSyntheticFixture(page);
    const complete = process.env.PWA_A11Y_COMPLETE === '1';
    const routes = complete ? completeRoutes : [
      {id: 'Start', kind: 'legacy-tab', label: 'Start'},
      {id: 'Finanzen', kind: 'legacy-tab', label: 'Finanzen'},
      {id: 'Erfassen', kind: 'legacy-tab', label: 'Erfassen'},
      {id: 'Planung', kind: 'legacy-tab', label: 'Planung'},
      {id: 'Mehr', kind: 'legacy-tab', label: 'Mehr'},
      {id: 'Darstellung', kind: 'legacy-settings', label: 'Darstellung'},
    ];
    const results = [];
    for (const route of routes) {
      if (complete) {
        await openCompleteRoute(page, route);
        results.push(await auditRoute(page, route.id));
        await returnToMore(page, route);
      } else {
        const openSettings = route.kind === 'legacy-settings';
        if (!openSettings) await page.getByRole('tab', { name: route.label }).click();
        results.push(await auditRoute(page, route.label, openSettings));
      }
    }
    assert.deepEqual(errors, [], `Browserfehler: ${errors.join(' | ')}`);
    const unnamed = results.flatMap(result => result.unnamed.map(item => ({ route: result.label, ...item })));
    const focusFailures = results.flatMap(result => result.focusFailures.map(item => ({ route: result.label, ...item })));
    assert.deepEqual(unnamed, [], `Unbenannte sichtbare Bedienelemente: ${JSON.stringify(unnamed)}`);
    assert.deepEqual(focusFailures, [], `Tastaturfokus fehlgeschlagen: ${JSON.stringify(focusFailures)}`);
    const horizontalOverflows = results.filter(result => result.horizontalOverflow.overflow);
    assert.deepEqual(horizontalOverflows, [], `Horizontaler Seitenüberlauf: ${JSON.stringify(horizontalOverflows)}`);
    const clippedControls = results.flatMap(result => result.clippedControls.map(item => ({ route: result.label, ...item })));
    assert.deepEqual(clippedControls, [], `Abgeschnittene Bedienelemente: ${JSON.stringify(clippedControls)}`);
    const report = {
      schema: complete ? 'haushaltsapp.current-complete-pwa-accessibility-audit.v1' : 'haushaltsapp.current-pwa-accessibility-audit.v1',
      generatedAt: new Date().toISOString(),
      commit: process.env.GIT_COMMIT || 'working-tree',
      fixture: 'synthetic-demo-household-v1',
      colorScheme: process.env.PWA_A11Y_COLOR_SCHEME === 'dark' ? 'dark' : 'light',
      viewport: viewportLabel,
      routes: results,
      controls: results.reduce((sum, result) => sum + result.controls, 0),
      disabledControls: results.reduce((sum, result) => sum + result.disabled, 0),
      unnamed: unnamed.length,
      focusFailures: focusFailures.length,
      horizontalOverflows: horizontalOverflows.length,
      clippedControls: clippedControls.length,
      smallTargets: results.flatMap(result => result.smallTargets.map(item => ({ route: result.label, ...item }))),
      errors: errors.length,
      ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
      coverage: complete ? `${results.length} reachable routes from current product gallery` : 'six primary routes',
    };
    const reportDate = process.env.PWA_A11Y_REPORT_DATE || (complete ? '2026-12-03' : '2026-12-02');
    const viewportSuffix = viewportLabel === '390x844' ? '' : `-${viewportLabel}`;
    const reportName = complete
      ? `current-complete-pwa-accessibility-audit${viewportSuffix}${report.colorScheme === 'dark' ? '-dark' : ''}-${reportDate}.json`
      : `current-pwa-accessibility-audit${viewportSuffix}-${reportDate}.json`;
    const reportPath = path.join(root, 'docs', 'ui-screenshots', reportName);
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(`FAIL current-pwa-accessibility-audit: ${error.message}`);
  process.exitCode = 1;
});
