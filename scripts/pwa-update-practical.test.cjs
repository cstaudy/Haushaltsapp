'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(__dirname, 'pwa-update-practical-test.cjs'), 'utf8');
const reportPath = path.join(root, 'docs', 'ui-screenshots', 'current-pwa-install-update-2026-12-07.json');

test('PWA update smoke runner is isolated and exercises the real service worker', () => {
  assert.match(script, /mobile[\\/]dist/);
  assert.match(script, /serviceWorkers:\s*['"]allow['"]/);
  assert.match(script, /mkdtempSync/);
  assert.match(script, /serviceWorker\?\.controller/);
  assert.match(script, /registration\.update\(\)/);
  assert.match(script, /oldCacheRemoved/);
  assert.match(script, /caches\.keys\(\)/);
  assert.match(script, /ASSET_ALLOWLIST/);
  assert.match(script, /fs\.rmSync\(profile/);
  assert.doesNotMatch(script, /pm\s+clear|adb\s+shell|cloud|password|token\s*=/i);
  assert.ok(fs.existsSync(path.join(root, 'mobile', 'dist', 'service-worker.js')));
});

test('PWA install/update evidence is versioned and secret-free', () => {
  assert.ok(fs.existsSync(reportPath), 'PWA-Installationsnachweis fehlt');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.equal(report.schema, 'haushaltsapp.current-pwa-install-update.v2');
  assert.match(report.commit, /^[0-9a-f]{7,40}$/i);
  assert.equal(report.fixture, 'synthetic-pwa-shell-v1');
  assert.equal(report.browser, 'Microsoft Edge');
  assert.equal(report.activeServiceWorker, true);
  assert.equal(report.reloadVerified, true);
  assert.equal(report.rotationVerified, true);
  assert.equal(report.oldCacheRemoved, true);
  assert.deepEqual(report.browserErrors, []);
  assert.match(report.serviceWorkerVersion, /^haushaltsplaner-pwa-[0-9a-f]{16}$/);
  assert.match(report.rotatedServiceWorkerVersion, /^haushaltsplaner-pwa-[0-9a-f]{16}$/);
  assert.notEqual(report.serviceWorkerVersion, report.rotatedServiceWorkerVersion);
  assert.match(report.ios, /^NOT_RUN:/);
  assert.ok(Array.isArray(report.cachedAssets) && report.cachedAssets.length > 0);
  assert.doesNotMatch(report.cachedAssets.join('\n'), /(?:backup|session|token|authorization)/i);
});
