'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('design preview is a local synthetic, accessible combined finance prototype', () => {
  const html = read('docs/design-preview/index.html');
  for (const variant of ['variant-a', 'variant-b', 'variant-c']) assert.match(html, new RegExp(variant));
  assert.match(html, /finalState\.variant/);
  assert.match(html, /data-testid="nav-' \+ id/);
  for (const id of ['capture-title', 'capture-amount', 'capture-save', 'balance-available', 'quick-booking', 'quick-receipt', 'quick-voice']) assert.match(html, new RegExp('data-testid="' + id + '"'));
  assert.match(html, /lang="de-AT"/);
  assert.match(html, /currency: 'EUR'/);
  assert.match(html, /Bestätigte Buchungen sind bereits im aktuellen Kontostand enthalten/);
  assert.match(html, /const calculate = data/);
  assert.match(html, /data-scope="personal"/);
  assert.match(html, /class="text-button"/);
  assert.doesNotMatch(html, /class="fixture-note"/);
  assert.match(html, /keine echten Finanzdaten und keinen Netzwerkzugriff/);
  assert.match(html, /color-scheme: dark/);
  for (const feature of ['Verfügbares Kontogeld', 'Monatlicher Überschuss', 'Als Nächstes fällig', 'chart-axis-label', 'budget-state-badge', 'data-theme-choice', 'data-module-move', 'data-nav="accounts"', 'data-nav="household"', 'data-nav="settings"']) assert.match(html, new RegExp(feature));
});

test('design preview does not contain credentials or external data sources', () => {
  const html = read('docs/design-preview/index.html');
  assert.doesNotMatch(html, /postgres(?:ql)?:\/\//i);
  assert.doesNotMatch(html, /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|DATABASE_URL|Authorization:/i);
  assert.doesNotMatch(html, /fetch\s*\(/);
  assert.match(html, /synthetic/);
});

test('design preview capture contains all combined screens and viewport/theme combinations', () => {
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'capture-design-preview.cjs')));
  const manifestPath = path.join(root, 'docs', 'design-preview', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.screenshots.length, 48);
  assert.deepEqual(new Set(manifest.variants), new Set(['a', 'b', 'c', 'final']));
  assert.ok(manifest.scenes.includes('settings'));
  assert.ok(manifest.scenes.includes('household'));
  assert.ok(manifest.scenes.includes('finances-analysis'));
  assert.deepEqual(new Set(manifest.screenshots.map(item => item.viewport)), new Set(['smartphone', 'desktop']));
  assert.deepEqual(new Set(manifest.screenshots.map(item => item.theme)), new Set(['light', 'dark']));
  for (const screenshot of manifest.screenshots) {
    assert.ok(fs.existsSync(path.join(root, screenshot.file)), screenshot.file);
    assert.equal(screenshot.viewportWidth, screenshot.viewport === 'smartphone' ? 390 : 1440);
    assert.equal(screenshot.viewportHeight, screenshot.viewport === 'smartphone' ? 844 : 1000);
    assert.equal(screenshot.breakpoint, screenshot.viewport === 'smartphone' ? 'mobile' : 'desktop');
    assert.ok(screenshot.horizontalOverflow <= 1, screenshot.file);
  }
});
