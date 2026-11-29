'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('design preview is a local synthetic, accessible three-variant prototype', () => {
  const html = read('docs/design-preview/index.html');
  for (const variant of ['variant-a', 'variant-b', 'variant-c']) assert.match(html, new RegExp(variant));
  assert.match(html, /data-testid="nav-\$\{id\}"/);
  for (const id of ['capture-title', 'capture-amount', 'capture-save']) assert.match(html, new RegExp(`data-testid="${id}"`));
  assert.match(html, /lang="de-AT"/);
  assert.match(html, /currency: 'EUR'/);
  assert.match(html, /Cloud standardmäßig aus/);
  assert.match(html, /Keine Netzwerkverbindung, keine echten Finanzdaten/);
  assert.match(html, /color-scheme: dark/);
});

test('design preview does not contain credentials or external data sources', () => {
  const html = read('docs/design-preview/index.html');
  assert.doesNotMatch(html, /postgres(?:ql)?:\/\//i);
  assert.doesNotMatch(html, /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|DATABASE_URL|Authorization:/i);
  assert.doesNotMatch(html, /fetch\s*\(/);
  assert.match(html, /synthetic/);
});

test('design preview capture and gallery artifacts are present', () => {
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'capture-design-preview.cjs')));
  const manifestPath = path.join(root, 'docs', 'design-preview', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.screenshots.length, 6);
  assert.deepEqual(new Set(manifest.variants), new Set(['a', 'b', 'c']));
  for (const screenshot of manifest.screenshots) assert.ok(fs.existsSync(path.join(root, screenshot.file)), screenshot.file);
});
