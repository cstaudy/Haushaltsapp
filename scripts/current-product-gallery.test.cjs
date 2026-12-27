'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'docs', 'ui-screenshots', 'current-product-gallery-2026-12-02.json');
const readManifest = () => JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

function safePath(relative) {
  const resolved = path.resolve(root, relative);
  assert.ok(resolved.startsWith(`${root}${path.sep}`), `Galeriepfad außerhalb des Repositories: ${relative}`);
  return resolved;
}

test('aktuelle echte Produktgalerie deckt synthetische Zustände und Viewports ab', () => {
  const manifest = readManifest();
  assert.equal(manifest.schema, 'haushaltsapp.current-product-gallery.v1');
  assert.equal(manifest.fixture, 'synthetic-multimonth-household-v1');
  assert.equal(manifest.browser, 'Microsoft Edge');
  assert.match(manifest.commit, /^[0-9a-f]{7,40}$/);
  assert.match(manifest.ios, /^NOT_RUN:/);
  assert.equal(manifest.screenshots.length, 18);
  const names = new Set(manifest.screenshots.map(item => item.name));
  for (const required of [
    'overview-desktop-light', 'finances-desktop-light', 'capture-desktop-light',
    'planning-desktop-light', 'more-desktop-light', 'settings-desktop-dark',
    'overview-desktop-dark', 'overview-mobile-dark', 'overview-mobile-light',
    'planning-mobile-light', 'capture-mobile-light', 'capture-mobile-dark',
    'planning-mobile-dark', 'finances-mobile-light', 'finances-mobile-dark',
    'more-mobile-light', 'more-mobile-dark', 'planning-details-open-mobile-light'
  ]) assert.ok([...names].some(name => name.endsWith(required)), required);
  assert.ok(manifest.screenshots.some(item => item.viewport === '390x844'));
  assert.ok(manifest.screenshots.some(item => item.viewport === '1440x1100'));
  assert.ok(manifest.screenshots.some(item => item.mode === 'light'));
  assert.ok(manifest.screenshots.some(item => item.mode === 'dark'));
  for (const item of manifest.screenshots) {
    assert.equal(item.platform, 'browser');
    assert.equal(item.status, 'current-actual-app');
    assert.doesNotMatch(item.file, /public-demo|design-preview/);
    const file = safePath(item.file);
    assert.ok(fs.existsSync(file), item.file);
    const bytes = fs.readFileSync(file);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', item.file);
    assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, item.viewport, item.file);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase(), item.sha256, item.file);
  }
});
