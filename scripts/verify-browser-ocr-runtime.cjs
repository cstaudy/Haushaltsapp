'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('./browser-tools/node_modules/playwright');

const dist = path.resolve(__dirname, '../mobile/dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const browserOcrSource = fs.readFileSync(path.resolve(__dirname, '../mobile/src/receiptBrowserOcr.mjs'), 'utf8');
assert.doesNotMatch(browserOcrSource, /https?:\/\//, 'Browser OCR adapter must not use a remote worker, model or service');

function safeFile(urlPath) {
  const decoded = decodeURIComponent(new URL(urlPath, 'http://localhost').pathname);
  if (decoded === '/') return path.join(dist, 'index.html');
  const absolute = path.resolve(dist, `.${decoded}`);
  return absolute.startsWith(`${dist}${path.sep}`) || absolute === path.join(dist, 'index.html') ? absolute : null;
}

(async () => {
  assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'Run `npm --prefix mobile run pwa:build` first');
  const server = http.createServer((request, response) => {
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const file = safeFile(request.url);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    if (path.basename(file) === 'service-worker.js') response.setHeader('Service-Worker-Allowed', '/');
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    page.on('dialog', async dialog => { await dialog.accept(); });
    const errors = [];
    const externalRequests = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin !== origin) { externalRequests.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
    page.on('requestfailed', request => errors.push(`request: ${request.url()} ${request.failure()?.errorText || ''}`));
    await page.goto(origin, { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForTimeout(5000);
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Haushalt & Dokumente' }).click();
    await page.getByRole('button', { name: 'Dokumente & Fotos' }).click();
    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByText('Bild auswählen', { exact: true }).click();
    const chooser = await chooserPromise;
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 520;
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#111'; context.font = 'bold 46px Arial'; context.fillText('TESTMARKT', 60, 90);
      context.font = '36px Arial'; context.fillText('12.11.2026', 60, 170); context.fillText('Brot 4,90 EUR', 60, 255);
      context.font = 'bold 42px Arial'; context.fillText('GESAMT 24,90 EUR', 60, 355);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await chooser.setFiles({ name: 'synthetic-receipt.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(() => document.body.innerText.includes('Ausgewählt: synthetic-receipt.png'), null, { timeout: 15000 });
    const ocrStartedAt = Date.now();
    await page.getByText('Erkannte Angaben prüfen', { exact: true }).waitFor({ timeout: 60000 });
    const ocrElapsedMs = Date.now() - ocrStartedAt;
    const text = await page.locator('body').innerText();
    assert.match(text, /TESTMARKT/);
    assert.match(text, /24,90/);
    await page.getByRole('button', { name: 'Angaben übernehmen' }).click();
    const formValues = await page.locator('input').evaluateAll(inputs => inputs.map(input => ({ placeholder: input.placeholder, value: input.value })));
    assert.ok(formValues.some(input => input.value === '24,90'), 'recognized receipt amount was not transferred to editable form');
    assert.ok(formValues.some(input => input.value === '2026-11-12'), 'recognized receipt date was not transferred to editable form');
    assert.ok(formValues.some(input => input.value === 'TESTMARKT'), 'recognized merchant was not transferred to editable form');
    await page.getByRole('tab', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'App & Personalisierung' }).click();
    await page.getByRole('button', { name: 'Meine Kategorien' }).click();
    await page.getByText('Vorhandene Kategorien', { exact: true }).waitFor({ timeout: 10000 });
    const categoryName = page.getByPlaceholder('z. B. Streaming');
    await categoryName.fill('SYNTHETIC_PARENT');
    await page.getByRole('button', { name: '+ Kategorie anlegen' }).click();
    await page.waitForFunction(() => document.querySelector('input[placeholder="z. B. Streaming"]')?.value === '', null, { timeout: 10000 });
    await page.getByRole('button', { name: 'SYNTHETIC_PARENT', exact: true }).click();
    await categoryName.fill('SYNTHETIC_CHILD');
    await page.getByRole('button', { name: '+ Kategorie anlegen' }).click();
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).click();
    await page.getByRole('button', { name: 'Reaktivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    assert.match(await page.locator('body').innerText(), /SYNTHETIC_CHILD · Archiviert/);
    await page.getByRole('button', { name: 'Reaktivieren: SYNTHETIC_CHILD' }).click();
    await page.getByRole('button', { name: 'Archivieren: SYNTHETIC_CHILD' }).waitFor({ timeout: 10000 });
    assert.equal(errors.length, 0, `Browser runtime errors: ${errors.join('; ')}`);
    assert.deepEqual(externalRequests, [], 'Browser OCR attempted to contact an external service');
    const browserHeapBytes = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
    console.log(JSON.stringify({ result: 'PASS', browser: 'Chromium', syntheticReceipt: true, recognizedProposalVisible: true, editableFieldsPrefilled: true, categoryParentChildCreateArchiveRestore: true, ocrElapsedMs, browserHeapBytes, externalRequests, errors }, null, 2));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });
