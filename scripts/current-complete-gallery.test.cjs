'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'docs', 'ui-screenshots', 'current-complete-product-gallery-2026-12-11.json');

test('complete current product gallery is synthetic, complete and hash-consistent', () => {
  assert.ok(fs.existsSync(manifestPath), 'current complete gallery manifest fehlt');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.schema, 'haushaltsapp.current-complete-product-gallery.v1');
  assert.equal(manifest.fixture, 'synthetic-multimonth-household-v1');
  assert.match(manifest.commit, /^[0-9a-f]{7,40}$|^working-tree$/i);
  assert.equal(manifest.screenshots.length, 92);
  assert.equal(manifest.coverage.iosNative.startsWith('NOT_RUN:'), true);

  const desktop = manifest.screenshots.filter(item => item.viewportClass === 'desktop-web');
  const mobile = manifest.screenshots.filter(item => item.viewportClass === 'mobile-web');
  assert.equal(desktop.length, 46);
  assert.equal(mobile.length, 46);
  assert.deepEqual(new Set(desktop.map(item => item.mode)), new Set(['light', 'dark']));
  assert.deepEqual(new Set(mobile.map(item => item.mode)), new Set(['light', 'dark']));
  assert.equal(new Set(mobile.filter(item => item.mode === 'light').map(item => item.route)).size, 23);
  assert.equal(new Set(mobile.filter(item => item.mode === 'dark').map(item => item.route)).size, 23);
  assert.equal(new Set(desktop.filter(item => item.mode === 'light').map(item => item.route)).size, 23);
  assert.equal(new Set(desktop.filter(item => item.mode === 'dark').map(item => item.route)).size, 23);

  const serialized = JSON.stringify(manifest);
  assert.doesNotMatch(serialized, /BEGIN (?:RSA|OPENSSH|EC) PRIVATE KEY|AKIA[0-9A-Z]{16}|(?:ghp|github_pat)_[A-Za-z0-9_]+|sk-[A-Za-z0-9_-]{20,}/);
  for (const item of manifest.screenshots) {
    const file = path.join(root, item.file);
    assert.ok(fs.existsSync(file), `${item.file} fehlt`);
    const digest = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
    assert.equal(digest, item.sha256, `${item.file} hat einen abweichenden SHA-256-Hash`);
    assert.match(item.viewport, /^\d+x\d+$/);
    assert.equal(item.status, 'current-actual-app');
  }
});

test('complete gallery runner enforces viewport and explicit text-clipping checks', () => {
  const runner = fs.readFileSync(path.join(root, 'scripts', 'capture-current-complete-gallery.cjs'), 'utf8');
  assert.match(runner, /async function assertViewportLayout\(/);
  assert.match(runner, /document\.documentElement\.scrollWidth/);
  assert.match(runner, /outOfViewport/);
  assert.match(runner, /clippedText/);
  assert.match(runner, /await assertViewportLayout\(page, route, mode, viewport\)/);
  assert.match(runner, /groupByLabel/);
  assert.match(runner, /'Kategorien': 'Kategorien & Ansicht'/);
  assert.match(runner, /await clickTab\(page, 'Finanzen'\);\s+await page\.getByTestId\('scope-private'\)/);
  assert.match(runner, /if \(!\(await target\.isVisible\(\)\) && groupByLabel\)/);
});

test('aktuelle Galerie vom 11.12.2026 belegt alle synthetischen Browseransichten', () => {
  const file = path.join(root, 'docs', 'ui-screenshots', 'current-complete-product-gallery-2026-12-11-final-review.json');
  const index = fs.readFileSync(path.join(root, 'docs', 'ui-screenshots', 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.match(index, /current-complete-product-gallery-2026-12-11-final-review\.html/);
  assert.match(index, /quality-review-2026-12-11\.md/);
  assert.equal(manifest.commit, 'working-tree');
  assert.equal(manifest.fixture, 'synthetic-multimonth-household-v1');
  assert.equal(manifest.screenshots.length, 92);
  assert.equal(manifest.coverage.iosNative.startsWith('NOT_RUN:'), true);
  const mobile = manifest.screenshots.filter(item => item.viewportClass === 'mobile-web');
  assert.equal(mobile.length, 46);
  assert.deepEqual(new Set(mobile.map(item => item.mode)), new Set(['light', 'dark']));
  assert.equal(new Set(mobile.filter(item => item.mode === 'light').map(item => item.route)).size, 23);
  assert.equal(new Set(mobile.filter(item => item.mode === 'dark').map(item => item.route)).size, 23);
  for (const item of manifest.screenshots) {
    const screenshot = path.join(root, item.file);
    assert.ok(fs.existsSync(screenshot), `${item.file} fehlt`);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(screenshot)).digest('hex').toUpperCase(), item.sha256, `${item.file} SHA-256`);
  }
});

test('browser acceptance scripts use the isolated Playwright runner', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'browser-tools', 'package.json'), 'utf8'));
  const loader = fs.readFileSync(path.join(root, 'scripts', 'playwright-loader.cjs'), 'utf8');
  assert.equal(packageJson.devDependencies.playwright, '1.65.2');
  assert.match(loader, /browser-tools[\s\S]*node_modules[\s\S]*playwright/);
  assert.match(loader, /HAUSHALTSAPP_BROWSER_TEST_NODE_MODULES/);
  for (const file of ['browser-practical-test.cjs', 'browser-two-user-ui-test.cjs', 'capture-current-complete-gallery.cjs', 'current-pwa-accessibility-audit.cjs']) {
    assert.match(fs.readFileSync(path.join(root, 'scripts', file), 'utf8'), /playwright-loader\.cjs/);
  }
});
