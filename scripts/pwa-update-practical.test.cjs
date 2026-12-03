'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(__dirname, 'pwa-update-practical-test.cjs'), 'utf8');

test('PWA update smoke runner is isolated and exercises the real service worker', () => {
  assert.match(script, /mobile[\\/]dist/);
  assert.match(script, /serviceWorkers:\s*['"]allow['"]/);
  assert.match(script, /mkdtempSync/);
  assert.match(script, /serviceWorker\?\.controller/);
  assert.match(script, /caches\.keys\(\)/);
  assert.match(script, /ASSET_ALLOWLIST/);
  assert.match(script, /fs\.rmSync\(profile/);
  assert.doesNotMatch(script, /pm\s+clear|adb\s+shell|cloud|password|token\s*=/i);
  assert.ok(fs.existsSync(path.join(root, 'mobile', 'dist', 'service-worker.js')));
});
