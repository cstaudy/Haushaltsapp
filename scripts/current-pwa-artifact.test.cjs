'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const reportPath = path.join(root, 'docs', 'ui-screenshots', 'current-pwa-artifact-2026-12-09.json');
const read = file => fs.readFileSync(file, 'utf8');

test('current PWA artifact is versioned, allowlisted and hash-consistent', () => {
  assert.ok(fs.existsSync(reportPath), 'aktuelles PWA-Artefaktmanifest fehlt');
  const report = JSON.parse(read(reportPath));
  assert.equal(report.schema, 'haushaltsapp.current-pwa-artifact.v1');
  assert.match(report.commit, /^[0-9a-f]{7,40}$/i);
  assert.match(report.buildVersion, /^[0-9a-f]{16}$/);
  assert.equal(report.allowlistedAssetCount, 9);
  assert.equal(report.runtimeVerified, true);
  assert.equal(report.runtimeVerificationCommand, 'node scripts/record-current-pwa-artifact.cjs');
  assert.ok(report.files.length >= 9);
  assert.match(report.ios, /^NOT_RUN:/);
  const fileNames = new Set(report.files.map(item => item.file));
  for (const required of ['index.html', 'manifest.webmanifest', 'service-worker.js', 'pwa-bootstrap.js']) assert.ok(fileNames.has(required), `${required} fehlt in der PWA-Allowlist`);
  for (const item of report.files) {
    assert.doesNotMatch(item.file, /(?:^|\.\.)[\\/]/);
    assert.ok(Number.isInteger(item.bytes) && item.bytes > 0);
    assert.match(item.sha256, /^[0-9A-F]{64}$/);
  }
  assert.doesNotMatch(report.files.map(item => item.file).join('\n'), /(?:backup|session|token)/i);

  if (process.env.PWA_ARTIFACT_REQUIRE_DIST === '1') {
    for (const item of report.files) {
      const file = path.resolve(dist, item.file);
      assert.ok(file.startsWith(`${dist}${path.sep}`));
      assert.ok(fs.existsSync(file), `${item.file} fehlt in mobile/dist`);
      const bytes = fs.readFileSync(file);
      assert.equal(bytes.length, item.bytes, `${item.file}: Bytezahl abweichend`);
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase(), item.sha256, `${item.file}: SHA-256 abweichend`);
    }
    const worker = read(path.join(dist, 'service-worker.js'));
    assert.match(worker, new RegExp(`haushaltsplaner-pwa-${report.buildVersion}`));
    assert.doesNotMatch(worker, /__PWA_[A-Z_]+__/);
    assert.doesNotMatch(worker, /authorization|sessionToken/i);
    const manifest = JSON.parse(read(path.join(dist, 'manifest.webmanifest')));
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.lang, 'de-AT');
  }
});
