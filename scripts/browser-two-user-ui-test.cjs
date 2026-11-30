'use strict';

// Two isolated browser contexts for synthetic UI state. This is deliberately
// separate from the backend and Android evidence: the repository browser page
// is an offline planning preview and does not claim cloud synchronization.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {URL} = require('node:url');

const root = path.resolve(__dirname, '..');
const key = 'haushaltsapp-browser-preview-v1';
const edgeCandidates = [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean);
const edge = edgeCandidates.find(candidate => fs.existsSync(candidate));

function contentType(file) {
  return {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml'}[path.extname(file).toLowerCase()] || 'application/octet-stream';
}
function safeFile(base, relative) {
  const rootPath = path.resolve(base); const resolved = path.resolve(rootPath, relative);
  return resolved === rootPath || resolved.startsWith(rootPath + path.sep) ? resolved : null;
}
function startServer() {
  const base = path.join(root, 'docs', 'browser-test');
  const server = http.createServer((request, response) => {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    const file = safeFile(base, url.pathname.slice(1) || 'index.html');
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end('not found'); return; }
    response.writeHead(200, {'cache-control': 'no-store', 'content-type': contentType(file), 'x-content-type-options': 'nosniff'});
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}
function fixture(user) {
  return {accounts: [{id: 1, bank: `${user}-Testbank`, name: `${user}-Privatkonto`, balance: user === 'Anna' ? 180000 : 95000}], entries: [], fixed: [], categories: ['Wohnen', 'Lebensmittel', 'Haustiere']};
}
async function runUser(page, user) {
  await page.goto(page.baseUrl, {waitUntil: 'domcontentloaded'});
  await page.evaluate(({storageKey, data}) => localStorage.setItem(storageKey, JSON.stringify(data)), {storageKey: key, data: fixture(user)});
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('[data-tab="entries"]').click();
  await page.locator('[data-action="new"]').click();
  const form = page.locator('#edit-form');
  await form.locator('input[name="label"]').fill(`${user}-private-buchung`);
  await form.locator('input[name="amount"]').fill('12,34');
  await form.locator('select[name="category"]').selectOption('Lebensmittel');
  await form.locator('select[name="scope"]').selectOption('private');
  await form.locator('select[name="kind"]').selectOption('expense');
  await form.locator('button[type="submit"]').click();
  await assertText(page, `${user}-private-buchung`);
  return `${user}-private-buchung`;
}
async function assertText(page, expected) {
  await assert.doesNotReject(async () => { await page.locator('body').waitFor({state: 'visible'}); });
  assert.match(await page.locator('body').innerText(), new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `Browsertext fehlt: ${expected}`);
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({chromium} = require('playwright')); } catch (error) { throw new Error('Playwright ist nicht installiert.', {cause: error}); }
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}/index.html`;
  const profileRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-two-user-browser-'));
  const contexts = [];
  const result = {schema: 'two-user-browser-ui-v1', syntheticOnly: true, dataReset: false, scenarios: [], notes: []};
  try {
    const browser = await chromium.launch({executablePath: edge, headless: true});
    const users = ['Anna', 'Ben'];
    const pages = {};
    for (const user of users) {
      const context = await browser.newContext({locale: 'de-DE', colorScheme: 'light', viewport: {width: 1280, height: 900}});
      contexts.push(context);
      const page = await context.newPage(); page.baseUrl = baseUrl; pages[user] = page;
      await runUser(page, user);
    }
    const annaBody = await pages.Anna.locator('body').innerText();
    const benBody = await pages.Ben.locator('body').innerText();
    assert.match(annaBody, /Anna-private-buchung/);
    assert.doesNotMatch(annaBody, /Ben-private-buchung/);
    assert.match(benBody, /Ben-private-buchung/);
    assert.doesNotMatch(benBody, /Anna-private-buchung/);
    result.scenarios.push({id: 'isolated-private-ui-state', status: 'PASS', expected: 'Private synthetische Buchungen bleiben je Browserkontext getrennt', actual: 'Anna und Ben sehen ausschließlich ihre eigene Buchung'});
    result.scenarios.push(...['concurrent-conflict', 'offline-replay', 'delete-sync', 'revoke-access', 'household-separation'].map(id => ({id, status: 'NOT_RUN', reason: 'Die vorhandene Browser-Preview ist ausdrücklich offline und besitzt keine Zwei-Nutzer-Synchronisierung; Backend- und Android-Nachweise bleiben getrennt.'})));
    result.notes.push('Die PASS-Aussage betrifft nur isolierte UI-/localStorage-Kontexte. Sie ersetzt keinen Backend- oder Zwei-AVD-Nachweis.');
    await browser.close();
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.scenarios.some(item => item.status === 'NOT_RUN') ? 2 : 0;
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profileRoot, {recursive: true, force: true});
  }
}
main().catch(error => { console.error(`FAIL browser-two-user-ui: ${error.message}`); process.exitCode = 1; });
