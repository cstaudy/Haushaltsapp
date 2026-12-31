'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('./playwright-loader.cjs');
const { startStaticServer } = require('../desktop/electron/local-server.cjs');

async function main() {
  const renderer = path.resolve(process.env.HAUSHALTSAPP_ELECTRON_RENDERER || path.resolve(__dirname, '../desktop/electron/renderer'));
  assert.ok(fs.existsSync(path.join(renderer, 'index.html')), 'Create the Electron renderer first');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-electron-browser-'));
  const local = await startStaticServer({ root: renderer, port: 0 });
  const context = await chromium.launchPersistentContext(profile, { headless: true, serviceWorkers: 'allow', viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  const externalRequests = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith(local.origin) && !/^(?:data|blob):/.test(request.url())) externalRequests.push(request.url());
  });
  try {
    await page.goto(local.origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForFunction(() => document.body?.innerText?.length > 20, null, { timeout: 30000 });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(1000);
    const startup = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const wasm = await fetch(window.__HAUSHALTSAPP_SQLITE_WASM_URL__);
      return {
        secure: isSecureContext,
        isolated: crossOriginIsolated,
        workerState: registration?.active?.state || null,
        wasmStatus: wasm.status,
        wasmBytes: (await wasm.arrayBuffer()).byteLength,
        text: document.body.innerText.slice(0, 900),
      };
    });
    assert.equal(startup.secure, true, 'Localhost must be a secure context');
    assert.equal(startup.isolated, true, 'SQLite WASM needs cross-origin isolation');
    assert.equal(startup.workerState, 'activated', 'The PWA service worker must activate on the Electron localhost origin');
    assert.equal(startup.wasmStatus, 200, 'SQLite WASM must load from the packaged renderer');
    assert.ok(startup.wasmBytes > 500000, 'SQLite WASM bundle is unexpectedly small');
    assert.doesNotMatch(startup.text, /Start nicht möglich|Datenbank antwortet nicht|Application Error/i, 'App failed to initialize its database');

    await page.getByRole('tab', { name: 'Erfassen' }).click();
    await page.getByLabel('Betrag in Euro').fill('18,34');
    const marker = `SYNTHETIC_ELECTRON_${Date.now()}`;
    await page.getByLabel('Beschreibung').fill(marker);
    await page.getByRole('button', { name: 'Buchung speichern' }).click();
    await page.getByText(marker, { exact: false }).waitFor({ timeout: 15000 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText(marker, { exact: false }).waitFor({ timeout: 15000 });
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText(marker, { exact: false }).waitFor({ timeout: 20000 });

    assert.equal(externalRequests.length, 0, `Unexpected external requests: ${externalRequests.join(', ')}`);
    assert.equal(pageErrors.length, 0, `Browser runtime errors: ${pageErrors.join('; ')}`);
    console.log(JSON.stringify({ result: 'PASS', startup, persistedBookingAfterReload: true, offlineReload: true, externalRequests: 0, pageErrors: 0 }, null, 2));
  } finally {
    await context.close();
    await local.close();
    const tempRoot = path.resolve(os.tmpdir());
    const resolvedProfile = path.resolve(profile);
    if (!resolvedProfile.startsWith(`${tempRoot}${path.sep}`) || !path.basename(resolvedProfile).startsWith('haushaltsapp-electron-browser-')) throw new Error('Refusing to remove a profile outside the isolated Electron browser test directory');
    fs.rmSync(resolvedProfile, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });
