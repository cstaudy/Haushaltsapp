'use strict';

// Practical browser storage test for the real webDocumentStore module.
// Only a disposable profile and synthetic document bytes are used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'mobile', 'src', 'webDocumentStore.mjs');
const reportDate = process.env.PWA_REPORT_DATE || '2026-12-03';
const output = path.join(root, 'docs', 'ui-screenshots', `current-pwa-storage-${reportDate}.json`);

function findEdge() {
  return [
    process.env.HAUSHALTSAPP_EDGE_PATH,
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean).find(file => fs.existsSync(file)) || null;
}

function startServer() {
  const moduleSource = fs.readFileSync(source, 'utf8');
  const html = '<!doctype html><html lang="de-AT"><meta charset="utf-8"><title>Haushaltsapp storage harness</title><body><main id="storage-test">Synthetischer Browser-Speichertest</main></body></html>';
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/storage-harness.html') {
      response.writeHead(200, {'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8'});
      response.end(html);
      return;
    }
    if (pathname === '/webDocumentStore.mjs') {
      response.writeHead(200, {'cache-control': 'no-store', 'content-type': 'text/javascript; charset=utf-8'});
      response.end(moduleSource);
      return;
    }
    if (pathname === '/favicon.ico') {
      response.writeHead(204);
      response.end();
      return;
    }
    response.writeHead(404, {'content-type': 'text/plain; charset=utf-8'});
    response.end('not found');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, 'localhost', () => resolve(server));
  });
}

async function main() {
  const edge = findEdge();
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try {
    ({chromium} = require('./playwright-loader.cjs'));
  } catch (error) {
    throw new Error('Playwright ist nicht installiert. Setze NODE_PATH auf den lokalen Playwright-Runner.', {cause: error});
  }
  const server = await startServer();
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-pwa-storage-'));
  const browser = await chromium.launch({executablePath: edge, headless: true});
  const context = await browser.newContext({locale: 'de-DE', viewport: {width: 1280, height: 900}});
  const firstTab = await context.newPage();
  const secondTab = await context.newPage();
  const errors = [];
  for (const page of [firstTab, secondTab]) {
    page.on('pageerror', error => errors.push(String(error.message || error)));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`http://localhost:${port}/storage-harness.html`, {waitUntil: 'domcontentloaded'});
  }
  const importStore = async page => page.evaluate(async () => Object.keys(await import('/webDocumentStore.mjs')));
  try {
    assert.deepEqual(await importStore(firstTab), ['createWebDocumentUrl', 'deleteWebDocument', 'getWebDocument', 'getWebDocumentInfo', 'listWebDocumentNames', 'putWebDocument', 'webDocumentUri']);
    assert.deepEqual(await importStore(secondTab), ['createWebDocumentUrl', 'deleteWebDocument', 'getWebDocument', 'getWebDocumentInfo', 'listWebDocumentNames', 'putWebDocument', 'webDocumentUri']);

    const firstUri = await firstTab.evaluate(async () => {
      const store = await import('/webDocumentStore.mjs?tab=one');
      return store.putWebDocument('1_1_receipt.png', new Blob(['synthetic-one'], {type: 'image/png'}));
    });
    assert.equal(firstUri, 'web-document:1_1_receipt.png');
    const visibleInSecondTab = await secondTab.evaluate(async () => {
      const store = await import('/webDocumentStore.mjs?tab=two');
      const info = await store.getWebDocumentInfo('1_1_receipt.png');
      return {names: await store.listWebDocumentNames(), info: info && {relativePath: info.relativePath, mimeType: info.mimeType, size: info.size}};
    });
    assert.deepEqual(visibleInSecondTab.names, ['1_1_receipt.png']);
    assert.deepEqual(visibleInSecondTab.info, {relativePath: '1_1_receipt.png', mimeType: 'image/png', size: 13});

    await Promise.all([
      firstTab.evaluate(async () => (await import('/webDocumentStore.mjs?tab=one-concurrent')).putWebDocument('2_2_alpha.pdf', new Blob(['alpha'], {type: 'application/pdf'}))),
      secondTab.evaluate(async () => (await import('/webDocumentStore.mjs?tab=two-concurrent')).putWebDocument('3_3_beta.jpg', new Blob(['beta'], {type: 'image/jpeg'}))),
    ]);
    const concurrentNames = await firstTab.evaluate(async () => (await import('/webDocumentStore.mjs?tab=one-list')).listWebDocumentNames());
    assert.deepEqual(concurrentNames, ['1_1_receipt.png', '2_2_alpha.pdf', '3_3_beta.jpg']);

    const oversized = await firstTab.evaluate(async () => {
      try {
        await (await import('/webDocumentStore.mjs?tab=oversized')).putWebDocument('4_4_large.pdf', new Blob([new Uint8Array(15 * 1024 * 1024 + 1)], {type: 'application/pdf'}));
        return {accepted: true};
      } catch (error) {
        return {accepted: false, message: String(error.message || error)};
      }
    });
    assert.equal(oversized.accepted, false);
    assert.match(oversized.message, /zu gro/i);

    const invalidPath = await secondTab.evaluate(async () => {
      try {
        await (await import('/webDocumentStore.mjs?tab=invalid')).getWebDocument('../outside.pdf');
        return {accepted: true};
      } catch (error) {
        return {accepted: false, message: String(error.message || error)};
      }
    });
    assert.equal(invalidPath.accepted, false);
    assert.match(invalidPath.message, /Ung.*lokal.*Dateipfad/i);
    assert.deepEqual(errors, [], `Browser meldete JavaScript-/Konsolenfehler: ${errors.join(' | ')}`);

    const report = {
      schema: 'haushaltsapp.current-pwa-storage.v1',
      generatedAt: new Date().toISOString(),
      source: 'mobile/src/webDocumentStore.mjs actual browser module',
      commit: process.env.GIT_COMMIT || execFileSync('git', ['rev-parse', '--short', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
      fixture: 'synthetic-browser-documents-v1',
      browser: 'Microsoft Edge',
      tabs: 2,
      multiTabReadAfterWrite: true,
      concurrentWrites: true,
      oversizedFileRejected: true,
      invalidPathRejected: true,
      storedDocuments: concurrentNames,
      browserErrors: errors,
      ios: 'NOT_RUN: Xcode/Apple device unavailable on Windows',
    };
    fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(JSON.stringify({tests: 4, pass: 4, fail: 0, storedDocuments: concurrentNames.length, output: path.relative(root, output)}));
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, {recursive: true, force: true});
  }
}

main().catch(error => {
  console.error(`FAIL pwa-storage-practical: ${error.message}`);
  process.exitCode = 1;
});
