'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'docs/browser-test');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const manifest = JSON.parse(read('manifest.webmanifest'));
const sw = read('service-worker.js');
const icon = read('icon.svg');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.start_url.startsWith('./'));
assert.ok(manifest.scope.startsWith('./'));
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length);
for (const iconEntry of manifest.icons) {
  assert.ok(fs.existsSync(path.resolve(root, iconEntry.src)), 'Missing manifest icon');
}
assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
assert.match(html, /apple-mobile-web-app-capable/);
assert.match(html, /serviceWorker\.register\('\.\/service-worker\.js'\)/);
assert.match(html, /location\.protocol === 'https:'/);
assert.match(html, /keine Synchronisierung/i);
assert.match(html, /id="export-demo"/);
assert.match(html, /haushaltsapp-demo-backup/);
assert.match(html, /nicht verschlüsselt/);
assert.match(sw, /caches\.open\(CACHE\)/);
assert.match(sw, /event\.request\.method !== 'GET'/);
assert.match(icon, /<svg\s/);
console.log('PWA shell checks passed (not a device or security test).');
