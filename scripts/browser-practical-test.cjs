'use strict';

// Reproducible local browser acceptance run. The runner is intentionally
// separate from run-full-regression.cjs because it needs an installed browser.
// It serves only repository files, uses only synthetic in-memory fixtures and
// launches a fresh Edge profile. No existing browser profile is opened.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');

function findEdge() {
  const candidates = [
    process.env.HAUSHALTSAPP_EDGE_PATH,
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  }[ext] || 'application/octet-stream';
}

function safeFile(rootDirectory, relative) {
  const resolvedRoot = path.resolve(rootDirectory);
  const resolved = path.resolve(resolvedRoot, relative);
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) return null;
  return resolved;
}

function startStaticServer() {
  const server = http.createServer((request, response) => {
    try {
      const requestUrl = new URL(request.url || '/', 'http://127.0.0.1');
      const isPublic = requestUrl.pathname.startsWith('/public/');
      const base = isPublic ? path.join(root, 'public-demo') : path.join(root, 'docs', 'browser-test');
      const relative = isPublic ? requestUrl.pathname.slice('/public/'.length) : requestUrl.pathname.slice(1);
      const file = safeFile(base, relative || 'index.html');
      if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        response.end('not found');
        return;
      }
      response.writeHead(200, {
        'cache-control': 'no-store',
        'content-type': contentType(file),
        'x-content-type-options': 'nosniff',
      });
      fs.createReadStream(file).pipe(response);
    } catch {
      response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('bad request');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function waitForText(page, expected, label) {
  return page.locator('body').innerText().then(text => {
    assert.match(text, expected, label);
    return text;
  });
}

async function clearLocalState(page) {
  await page.evaluate(async () => {
    localStorage.clear();
    if (typeof indexedDB?.databases === 'function') {
      for (const item of await indexedDB.databases()) {
        if (item.name) indexedDB.deleteDatabase(item.name);
      }
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
}

async function testBrowserPreview(page, base) {
  await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
  await clearLocalState(page);
  assert.match(await page.title(), /Haushaltsplaner/);
  assert.equal(await page.locator('link[rel="manifest"]').count(), 1);

  await page.locator('[data-tab="accounts"]').click();
  await page.locator('[data-action="new"]').click();
  const account = page.locator('#edit-form');
  await account.locator('input[name="bank"]').fill('Synthetikbank');
  await account.locator('input[name="label"]').fill('Testkonto');
  await account.locator('input[name="amount"]').fill('1234,56');
  await account.locator('button[type="submit"]').click();
  await waitForText(page, /Testkonto/, 'Browser-Konto wurde nicht angezeigt');

  await page.locator('[data-tab="entries"]').click();
  await page.locator('[data-action="new"]').click();
  const entry = page.locator('#edit-form');
  await entry.locator('input[name="label"]').fill('Synthetischer Einkauf');
  await entry.locator('input[name="amount"]').fill('12,34');
  await entry.locator('select[name="category"]').selectOption({ index: 0 });
  await entry.locator('select[name="scope"]').selectOption('private');
  await entry.locator('select[name="kind"]').selectOption('expense');
  await entry.locator('button[type="submit"]').click();
  await waitForText(page, /Synthetischer Einkauf/, 'Browser-Buchung wurde nicht angezeigt');

  await page.locator('[data-tab="fixed"]').click();
  await page.locator('[data-action="new"]').click();
  const fixed = page.locator('#edit-form');
  await fixed.locator('input[name="label"]').fill('Synthetisches Abo');
  await fixed.locator('input[name="amount"]').fill('4,56');
  await fixed.locator('select[name="category"]').selectOption('Abonnements');
  await fixed.locator('button[type="submit"]').click();
  await waitForText(page, /Synthetisches Abo/, 'Browser-Fixkosten wurden nicht angezeigt');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('[data-tab="entries"]').click();
  await waitForText(page, /Synthetischer Einkauf/, 'Lokale Browser-Persistenz fehlt');
  console.log('PASS browser-preview: Navigation, Konto, Buchung, Fixkosten und Persistenz');
}

async function testPublicDemo(page, base) {
  await page.goto(`${base}/public/index.html`, { waitUntil: 'domcontentloaded' });
  await clearLocalState(page);
  assert.match(await page.title(), /Haushalts/);

  await page.locator('[data-tab="entries"]').click();
  await waitForText(page, /Dein Geld im Überblick|Buchungen im Monat/, 'Finanzbereich fehlt');
  const monthText = await page.locator('body').innerText();
  const selectedMonth = monthText.match(/Monatsplan bearbeiten · (\d{4}-\d{2})/)?.[1];
  assert.match(selectedMonth || '', /^\d{4}-(0[1-9]|1[0-2])$/, 'Angezeigter Testmonat fehlt');
  await page.locator('[data-action="quick-entry"]').click();
  const entry = page.locator('#edit-form');
  await entry.locator('input[name="label"]').fill('Browser-Testausgabe');
  await entry.locator('input[name="amount"]').fill('8,90');
  await entry.locator('select[name="category"]').selectOption({ index: 0 });
  await entry.locator('select[name="scope"]').selectOption('private');
  await entry.locator('select[name="kind"]').selectOption('expense');
  await entry.locator('input[name="date"]').fill(`${selectedMonth}-28`);
  await entry.locator('button[type="submit"]').click();
  await waitForText(page, /Browser-Testausgabe/, 'Öffentliche Demo-Buchung wurde nicht angezeigt');

  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-section="fixed"]').click();
  await page.locator('[data-action="new"]').click();
  const fixed = page.locator('#edit-form');
  await fixed.locator('input[name="label"]').fill('Jährliche Testgebühr');
  await fixed.locator('input[name="amount"]').fill('120,00');
  await fixed.locator('select[name="category"]').selectOption('Kredite & Raten');
  await fixed.locator('select[name="paymentFrequency"]').selectOption('yearly');
  await fixed.locator('input[name="dueDay"]').fill('15');
  await fixed.locator('input[name="startMonth"]').fill('2026-11');
  await fixed.locator('button[type="submit"]').click();
  await waitForText(page, /Jährliche Testgebühr/, 'Jährlicher Plan wurde nicht angezeigt');

  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-section="categories"]').click();
  const budget = page.locator('input.variable-budget').first();
  await budget.fill('50,00');
  await budget.dispatchEvent('change');
  assert.equal(await page.locator('input.variable-budget').first().inputValue(), '50,00', 'Budgetänderung wurde nicht im Eingabefeld gehalten');

  await page.locator('[data-tab="home"]').click();
  const goal = page.locator('#savings-goal-form');
  await goal.locator('input[name="label"]').fill('Synthetisches Sparziel');
  await goal.locator('input[name="target"]').fill('500,00');
  await goal.locator('input[name="saved"]').fill('100,00');
  await goal.locator('input[name="deadline"]').fill('2027-06');
  await goal.locator('button[type="submit"]').click();
  await page.waitForSelector('.dashboard-goal input[name="label"]');
  assert.equal(await page.locator('.dashboard-goal input[name="label"]').first().inputValue(), 'Synthetisches Sparziel', 'Sparziel wurde nicht angezeigt');

  await page.locator('[data-tab="more"]').click();
  await page.locator('[data-tab="receipts"]').click();
  await page.locator('details').filter({ hasText: 'Kontoauszüge lokal prüfen' }).first().locator('summary').first().click();
  const csv = Buffer.from('Datum;Buchungstext;Betrag\n28.11.2026;Synthetische Datei;-5,00\n', 'utf8');
  const pdf = Buffer.from('%PDF-1.4\n% synthetischer Test\n%%EOF\n', 'ascii');
  await page.locator('#starter-statements').setInputFiles([
    { name: 'synthetic.csv', mimeType: 'text/csv', buffer: csv },
    { name: 'synthetic.pdf', mimeType: 'application/pdf', buffer: pdf },
  ]);
  await page.waitForFunction(() => document.querySelector('#starter-statement-result')?.textContent.includes('PDF erkannt'));
  await waitForText(page, /PDF erkannt|synthetic\.pdf/, 'PDF-Datei wurde nicht als lokale Vorschau erkannt');

  await page.locator('[data-action="scan"]').click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  await page.locator('#scan-file').setInputFiles({ name: 'synthetic-receipt.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('#scan-image-preview');
  await waitForText(page, /Lokale Bildvorschau|Bilderkennung|lokale Bilderkennung/, 'Synthetisches Foto wurde nicht lokal verarbeitet');

  await page.locator('#scan-file').setInputFiles({ name: 'synthetic-receipt.pdf', mimeType: 'application/pdf', buffer: pdf });
  await waitForText(page, /PDF ausgewählt/, 'Synthetisches PDF wurde im Belegpfad nicht erkannt');
  await page.locator('[data-action="sample-receipt"]').click();
  await page.waitForSelector('#scan-review');
  await waitForText(page, /Vorschlag prüfen und ändern|Fiktiver Beispielbeleg/, 'Bestätigungsprüfung für Belegvorschlag fehlt');

  await page.locator('[data-action="close-scan"]').click();
  const statementDetails = page.locator('details').filter({ hasText: 'Kontoauszüge lokal prüfen' }).first();
  if (!(await statementDetails.evaluate(element => element.open))) await statementDetails.locator('summary').first().click();
  const pdfDetails = statementDetails.locator('details').filter({ hasText: 'PDF-Text manuell als Vorschau prüfen' }).first();
  if (!(await pdfDetails.evaluate(element => element.open))) await pdfDetails.locator('summary').first().click();
  const pdfText = page.locator('#starter-pdf-text');
  if (await pdfText.count()) {
    await pdfText.fill('28.11.2026 | Synthetische PDF-Zeile | -5,00');
    await page.locator('#starter-pdf-check').click();
    await waitForText(page, /gezählte Buchungen|2026-11/, 'Manuelle PDF-Textprüfung fehlt');
  }

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('[data-tab="home"]').click();
  await waitForText(page, /Synthetisches Sparziel/, 'Öffentliche Demo-Persistenz fehlt');
  console.log('PASS public-demo: Finanzplanung, Jahresplan, Budget, Sparziel, Foto/PDF-Import und Bestätigung');
}

async function main() {
  const edge = findEdge();
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try {
    ({ chromium } = require('./playwright-loader.cjs'));
  } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', { cause: error });
  }

  const server = await startStaticServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-edge-test-'));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: edge,
    headless: true,
    locale: 'de-DE',
    colorScheme: 'light',
    viewport: { width: 1280, height: 900 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error.message || error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    const base = `http://127.0.0.1:${port}`;
    await testBrowserPreview(page, base);
    await testPublicDemo(page, base);
    assert.deepEqual(errors, [], `Browser meldete JavaScript-/Konsolenfehler: ${errors.join(' | ')}`);
    console.log('TOTAL browser-practical: tests=2 pass=2 fail=0');
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(`FAIL browser-practical: ${error.message}`);
  process.exitCode = 1;
});
