import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { hasVerifiedIndexedDbMigration } from './indexedDbExpoSqlite.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('migration proof accepts only matching current snapshot and immutable source backup', async () => {
  const source = new Uint8Array([83, 81, 76, 105, 116, 101, 0, 1]);
  const currentBytes = new Uint8Array([83, 81, 76, 105, 116, 101, 2, 3]);
  const sourceDigest = digest(source);
  const current = { sourceDigest, digest: digest(currentBytes), byteLength: currentBytes.byteLength };
  const adapter = { inspect: async () => current, exportDatabaseBytes: async () => currentBytes, getMigrationBackup: async () => ({ sourceDigest, bytes: source }) };
  assert.equal(await hasVerifiedIndexedDbMigration(adapter), true);
  assert.equal(await hasVerifiedIndexedDbMigration({ ...adapter, exportDatabaseBytes: async () => new Uint8Array([0]) }), false);
  assert.equal(await hasVerifiedIndexedDbMigration({ ...adapter, getMigrationBackup: async () => ({ sourceDigest, bytes: new Uint8Array([0]) }) }), false);
  assert.equal(await hasVerifiedIndexedDbMigration({ ...adapter, inspect: async () => ({ ...current, sourceDigest: null }) }), false);
});

test('fresh IndexedDB databases do not claim a completed legacy migration', async () => {
  const adapter = { inspect: async () => null, exportDatabaseBytes: async () => null, getMigrationBackup: async () => null };
  assert.equal(await hasVerifiedIndexedDbMigration(adapter), false);
});
