'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('./browser-tools/node_modules/playwright');

(async () => {
  const engine = process.env.PWA_ENGINE === 'webkit' ? require('./browser-tools/node_modules/playwright').webkit : chromium;
  const browser = await engine.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('https://haushaltsapp-expo-pwa-test.onrender.com/', { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForTimeout(6000);
    await page.evaluate(() => navigator.serviceWorker.ready);
    if (process.env.PWA_ENGINE === 'webkit') console.log('WebKit initial screen:', (await page.locator('body').innerText()).slice(0, 1200));
    await page.getByRole('tab', { name: 'Erfassen' }).click();
    await page.getByLabel('Betrag in Euro').fill('12,34');
    const syntheticDescription = `SYNTHETIC_LIVE_PWA_${Date.now()}`;
    await page.getByLabel('Beschreibung').fill(syntheticDescription);
    await page.getByRole('button', { name: 'Buchung speichern' }).click();
    await page.getByText(syntheticDescription, { exact: false }).waitFor({ timeout: 15000 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText(syntheticDescription, { exact: false }).waitFor({ timeout: 15000 });
    await page.context().setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText(syntheticDescription, { exact: false }).waitFor({ timeout: 20000 });
    const result = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const wasmResponse = await fetch(window.__HAUSHALTSAPP_SQLITE_WASM_URL__);
      const wasmBytes = await wasmResponse.arrayBuffer();
      const databases = await indexedDB.databases();
      return {
        title: document.title,
        isolated: window.crossOriginIsolated,
        workerState: registration?.active?.state || null,
        workerScope: registration?.scope || null,
        wasmStatus: wasmResponse.status,
        wasmBytes: wasmBytes.byteLength,
        indexedDbDatabases: databases.map(item => item.name),
        appText: document.body.innerText.slice(0, 1000),
        offline: !navigator.onLine,
      };
    });
    assert.equal(result.isolated, true, 'COOP/COEP did not enable crossOriginIsolated');
    assert.equal(result.workerState, 'activated', 'PWA service worker did not activate');
    assert.equal(result.wasmStatus, 200, 'SQLite WASM asset did not load');
    assert.ok(result.wasmBytes > 500000, 'SQLite WASM asset is unexpectedly small');
    assert.equal(pageErrors.length, 0, `Browser runtime errors: ${pageErrors.join('; ')}`);
    assert.equal(result.offline, true, 'offline mode was not active');
    console.log(JSON.stringify({ ...result, persistedSyntheticBooking: true, offlineStart: true, pageErrors }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.stack || String(error));
  process.exitCode = 1;
});
