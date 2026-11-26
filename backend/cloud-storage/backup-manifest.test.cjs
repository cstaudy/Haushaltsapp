'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalBackupManifest, backupManifestSha256 } = require('./backup-manifest.cjs');

const parts = [
  { index: 1, sizeBytes: 7, ciphertextSha256: 'b'.repeat(64) },
  { index: 0, sizeBytes: 5, ciphertextSha256: 'a'.repeat(64) }
];

test('canonical manifest is independent of input order and excludes object IDs', () => {
  assert.equal(canonicalBackupManifest(parts), `0:5:${'a'.repeat(64)}|1:7:${'b'.repeat(64)}`);
  assert.equal(backupManifestSha256(parts), backupManifestSha256([...parts].reverse()));
  assert.equal(backupManifestSha256(parts), backupManifestSha256(parts.map(part => ({ ...part, objectId: 'different' }))));
});

test('canonical manifest rejects malformed registered-part metadata', () => {
  assert.throws(() => canonicalBackupManifest([{ index: 0, sizeBytes: 1, ciphertextSha256: 'bad' }]), /Manifest/);
  assert.throws(() => canonicalBackupManifest([]), /Manifest/);
});
