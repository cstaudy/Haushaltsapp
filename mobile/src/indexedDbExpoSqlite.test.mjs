import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateSqliteBytesToIndexedDb } from './indexedDbExpoSqlite.mjs';

const sourceBytes = new Uint8Array([83, 81, 76, 105, 116, 101, 0, 7]);
const sourceDigest = async bytes => [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes))].map(byte => byte.toString(16).padStart(2, '0')).join('');

function database() {
  return { exec(sql) {
    if (sql === 'PRAGMA integrity_check') return [{ values: [['ok']] }];
    if (sql === 'PRAGMA foreign_key_check') return [];
    return [];
  } };
}

test('raw SQLite migration imports exact OPFS bytes and verifies the target before commit', async () => {
  let imported;
  const adapter = {
    async inspect() { return null; },
    async getMigrationBackup() { return null; },
    async importDatabaseBytes(bytes, options) {
      imported = { bytes: bytes.slice(), options };
      await options.validate(database());
      return { generation: 1, userVersion: options.targetUserVersion };
    },
  };
  let appValidation = false;
  const result = await migrateSqliteBytesToIndexedDb(sourceBytes, adapter, {
    targetUserVersion: 4,
    validate() { appValidation = true; },
  });
  assert.deepEqual(imported.bytes, sourceBytes);
  assert.equal(imported.options.expectedDigest, await sourceDigest(sourceBytes));
  assert.equal(imported.options.targetUserVersion, 4);
  assert.equal(appValidation, true);
  assert.equal(result.alreadyImported, false);
  assert.equal(result.generation, 1);
});

test('raw SQLite migration recognizes only an exact prior source backup as an idempotent retry', async () => {
  const digest = await sourceDigest(sourceBytes);
  const adapter = {
    async inspect() { return { generation: 1, userVersion: 4, sourceDigest: digest }; },
    async getMigrationBackup() { return { sourceDigest: digest, bytes: sourceBytes.slice() }; },
    async importDatabaseBytes() { assert.fail('an idempotent retry must not import again'); },
  };
  const result = await migrateSqliteBytesToIndexedDb(sourceBytes, adapter, { targetUserVersion: 4 });
  assert.equal(result.alreadyImported, true);
  await assert.rejects(migrateSqliteBytesToIndexedDb(new Uint8Array([...sourceBytes, 8]), adapter, { targetUserVersion: 4 }), /Refusing to overwrite/);
});

test('raw SQLite migration rejects empty bytes, missing version and integrity failures', async () => {
  const adapter = { async inspect() { return null; }, async getMigrationBackup() { return null; }, async importDatabaseBytes() { return { generation: 1 }; } };
  await assert.rejects(migrateSqliteBytesToIndexedDb(new Uint8Array(), adapter, { targetUserVersion: 0 }), /empty or unsupported/);
  await assert.rejects(migrateSqliteBytesToIndexedDb(sourceBytes, adapter), /target SQLite user_version/);
  const invalidAdapter = { ...adapter, async importDatabaseBytes(_bytes, options) { await options.validate({ exec(sql) { return sql.includes('integrity_check') ? [{ values: [['corrupt']] }] : []; } }); } };
  await assert.rejects(migrateSqliteBytesToIndexedDb(sourceBytes, invalidAdapter, { targetUserVersion: 0 }), /integrity check failed/);
});
