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
  await page.getByRole('tab', { name: 'Mehr' }).click();
  await page.getByText('Beispielhaushalt öffnen', { exact: true }).click();
  await page.waitForTimeout(900);
  await page.getByRole('tab', { name: 'Start' }).click();
  await page.getByText('Synthetik · Mehrmonats-Haushalt', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
}

async function auditRoute(page, label, openSettings = false) {
  if (openSettings) {
    await page.getByRole('tab', { name: 'Mehr' }).click();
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
  return { label, controls: controls.length, disabled: controls.filter(control => control.disabled).length, unnamed, focusFailures };
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', { cause: error });
  }
  const server = await startServer();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-a11y-'));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: edge,
    headless: true,
    locale: 'de-DE',
    colorScheme: 'light',
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    await clearBrowserState(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: 'Mehr' }).waitFor({ state: 'visible', timeout: 30000 });
    await seedSyntheticFixture(page);
    const routes = [
      ['Start', false], ['Finanzen', false], ['Erfassen', false],
      ['Planung', false], ['Mehr', false], ['Darstellung', true],
    ];
    const results = [];
    for (const [label, openSettings] of routes) {
      if (!openSettings) await page.getByRole('tab', { name: label }).click();
      results.push(await auditRoute(page, label, openSettings));
    }
    assert.deepEqual(errors, [], `Browserfehler: ${errors.join(' | ')}`);
    const unnamed = results.flatMap(result => result.unnamed.map(item => ({ route: result.label, ...item })));
    const focusFailures = results.flatMap(result => result.focusFailures.map(item => ({ route: result.label, ...item })));
    assert.deepEqual(unnamed, [], `Unbenannte sichtbare Bedienelemente: ${JSON.stringify(unnamed)}`);
    assert.deepEqual(focusFailures, [], `Tastaturfokus fehlgeschlagen: ${JSON.stringify(focusFailures)}`);
    const report = {
      schema: 'haushaltsapp.current-pwa-accessibility-audit.v1',
      generatedAt: new Date().toISOString(),
      commit: process.env.GIT_COMMIT || 'working-tree',
      fixture: 'synthetic-multimonth-household-v1',
      viewport: '390x844',
      routes: results,
      controls: results.reduce((sum, result) => sum + result.controls, 0),
      disabledControls: results.reduce((sum, result) => sum + result.disabled, 0),
      unnamed: unnamed.length,
      focusFailures: focusFailures.length,
      errors: errors.length,
      ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
    };
    const reportPath = path.join(root, 'docs', 'ui-screenshots', 'current-pwa-accessibility-audit-2026-12-02.json');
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
