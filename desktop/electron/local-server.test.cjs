'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startStaticServer } = require('./local-server.cjs');

test('serves the local Expo renderer with SQLite isolation headers and no write methods', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-electron-'));
  fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><title>test</title>');
  fs.writeFileSync(path.join(root, 'db.wasm'), 'wasm-fixture');
  const port = 42000 + Math.floor(Math.random() * 10000);
  const local = await startStaticServer({ root, port });
  t.after(async () => { await local.close(); fs.rmSync(root, { recursive: true, force: true }); });
  assert.match(local.origin, /^http:\/\/localhost:/);

  const page = await fetch(local.origin);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('cross-origin-opener-policy'), /same-origin/);
  assert.equal(page.headers.get('cross-origin-embedder-policy'), 'require-corp');
  assert.equal(page.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(page.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await fetch(`${local.origin}/db.wasm`)).headers.get('content-type'), 'application/wasm');
  assert.equal((await fetch(`${local.origin}/db.wasm`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${local.origin}/missing.js`)).status, 404);
});

test('rejects encoded traversal outside the packaged renderer', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-electron-'));
  fs.writeFileSync(path.join(root, 'index.html'), 'safe');
  const port = 42000 + Math.floor(Math.random() * 10000);
  const local = await startStaticServer({ root, port });
  t.after(async () => { await local.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const result = await fetch(`${local.origin}/%2e%2e/%2e%2e/etc/passwd`);
  assert.equal(result.status, 404);
});
