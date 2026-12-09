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
  const { chromium } = require('./playwright-loader.cjs');
  const server = await startServer();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-design-interaction-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: edge, headless: true, locale: 'de-DE', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?variant=final&theme=dark`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('[data-testid="nav-overview"]').waitFor({ state: 'attached', timeout: 10000 });
    const result = await page.evaluate(() => {
      const visible = element => { const rect = element.getBoundingClientRect(); return getComputedStyle(element).display !== 'none' && rect.width > 0 && rect.height > 0; };
      const click = selector => { const element = Array.from(document.querySelectorAll(selector)).find(visible); if (!element) throw new Error('missing interactive element: ' + selector); element.click(); };
      const initial = { className: document.body.className, available: document.querySelector('[data-testid="balance-available"]').textContent, theme: document.documentElement.dataset.theme };
      click('[data-testid="mobile-nav-capture"]');
      return { ...initial, captureTitle: document.querySelector('h1').textContent };
    });
    assert.match(result.className, /variant-final/);
    assert.match(result.available, /3\.045,10/);
    assert.equal(result.theme, 'dark');
    assert.match(result.captureTitle, /Erfassen/);
    const saved = await page.evaluate(() => {
      const form = document.querySelector('#capture-form');
      form.querySelector('#capture-title').value = 'Synthetischer Testkauf';
      form.querySelector('#capture-amount').value = '12,34';
      form.querySelector('[data-testid="capture-confirm"]').checked = true;
      form.requestSubmit();
      return document.querySelector('h1').textContent;
    });
    assert.match(saved, /Finanzen/);
    const customized = await page.evaluate(() => {
      document.querySelector('[data-testid="mobile-nav-more"]').click();
      const planningToggle = document.querySelector('[data-module="planning"]');
      if (planningToggle) throw new Error('obsolete planning module still exposed');
      const goalsToggle = document.querySelector('[data-module="goals"]');
      goalsToggle.checked = false;
      goalsToggle.dispatchEvent(new Event('change', { bubbles: true }));
      return { title: document.querySelector('h1').textContent, goalsChecked: goalsToggle.checked };
    });
    assert.match(customized.title, /Mehr/);
    assert.equal(customized.goalsChecked, false);
    const appearance = await page.evaluate(() => {
      const visible = element => { const rect = element.getBoundingClientRect(); return getComputedStyle(element).display !== 'none' && rect.width > 0 && rect.height > 0; };
      const settingsButton = Array.from(document.querySelectorAll('[data-nav="settings"]')).find(visible);
      settingsButton.click();
      document.querySelector('[data-theme-choice="system"]').click();
      document.querySelector('[data-accent="blue"]').click();
      return { title: document.querySelector('h1').textContent, theme: document.documentElement.dataset.theme, accent: document.body.dataset.accent };
    });
    assert.match(appearance.title, /Darstellung/);
    assert.equal(appearance.theme, 'system');
    assert.equal(appearance.accent, 'blue');
    console.log('PASS design-preview-interaction: kombinierte Richtung, Erfassung, Darstellung und Module');
  } finally {
    await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(`FAIL design-preview-interaction: ${error.message}`); process.exitCode = 1; });
