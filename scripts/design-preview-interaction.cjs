'use strict';

// Reproducible browser interaction probe for the isolated design preview.
// It uses only loopback, a temporary Edge profile and embedded synthetic data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');
const previewRoot = path.join(root, 'docs', 'design-preview');

function findEdge() {
  return [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']
    .filter(Boolean).find(file => fs.existsSync(file));
}

function startServer() {
  const server = http.createServer((request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      const candidate = path.resolve(previewRoot, decodeURIComponent(url.pathname.slice(1) || 'index.html'));
      if (!candidate.startsWith(previewRoot + path.sep) || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) { response.writeHead(404); response.end('not found'); return; }
      response.writeHead(200, { 'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff' });
      fs.createReadStream(candidate).pipe(response);
    } catch { response.writeHead(400); response.end('bad request'); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}

async function main() {
  const edge = findEdge();
  if (!edge) throw new Error('Microsoft Edge wurde nicht gefunden');
  const { chromium } = require('playwright');
  const server = await startServer();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-design-interaction-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: edge, headless: true, locale: 'de-DE', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?variant=c&theme=dark`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="nav-overview"]').waitFor({ state: 'attached' });
    assert.equal(await page.locator('body').getAttribute('class'), 'variant-c');
    assert.equal(await page.locator('html').evaluate(node => node.classList.contains('dark')), true);
    await page.locator('[data-testid="mobile-nav-capture"]').click();
    await page.locator('[data-testid="capture-title"]').fill('Synthetischer Testkauf');
    await page.locator('[data-testid="capture-amount"]').fill('12,34');
    await page.locator('[data-testid="capture-confirm"]').check();
    await page.locator('[data-testid="capture-save"]').click();
    await page.locator('text=Synthetische Buchung gespeichert').waitFor();
    await page.locator('[data-testid="mobile-nav-more"]').click();
    const planningToggle = page.locator('[data-module="planning"]');
    await planningToggle.uncheck();
    assert.equal(await planningToggle.isChecked(), false);
    await page.locator('[data-testid="mobile-nav-overview"]').click();
    assert.equal(await page.locator('main h2').filter({ hasText: 'Plan und Ist' }).count(), 0);
    console.log('PASS design-preview-interaction: Variante C, Dunkelmodus, Buchungsbestätigung und Modulumschaltung');
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(`FAIL design-preview-interaction: ${error.message}`); process.exitCode = 1; });
