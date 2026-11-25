'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createPersistentCloudStorage } = require('./persistent.cjs');

const id = '12345678-1234-1234-1234-123456789abc';
const hash = 'a'.repeat(64);

function harness(handler) {
  const calls = [];
  const client = {
    async query(sql, params) {
      calls.push([sql, params]);
      return handler(sql, params);
    },
    release() {},
  };
  return { calls, pool: { async connect() { return client; } } };
}

const objectStore = { async putIfAbsent() { return { created: true, same: false }; }, async read() { return Buffer.from('x'); } };

test('persistent adapter remains disabled by default', () => {
  assert.throws(() => createPersistentCloudStorage({ objectStore, authenticate: async () => 'synthetic_A' }), /disabled/);
});

test('persistent registration uses server identity, runtime role, and parameters', async () => {
  const h = harness(sql => {
    if (sql.startsWith('INSERT')) return { rows: [{ id, kind: 'receipt', bucket: 'haushaltsapp-receipts', object_key: `v1/${id}`, size_bytes: '1', ciphertext_sha256: hash, state: 'pending' }] };
    return { rows: [] };
  });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore, authenticate: async () => 'synthetic_A' });
  const result = await api.registerPrivateFile({ owner_id: 'synthetic_B' }, { kind: 'receipt', sizeBytes: 1, ciphertextSha256: hash });
  assert.equal(result.id, id);
  assert.equal(h.calls.some(([sql]) => sql === 'SET LOCAL ROLE haushaltsapp_cloud_runtime'), true);
  assert.deepEqual(h.calls.find(([sql]) => sql.startsWith('INSERT'))[1], ['synthetic_A', 'receipt', 1, hash]);
});

test('capability preflight exposes missing verification rights without owner fallback', async () => {
  const h = harness(sql => sql.startsWith('SELECT\n        has_table_privilege') ? { rows: [{ file_update: false, backup_update: false, parts_insert: false }] } : { rows: [] });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore, authenticate: async () => 'synthetic_A' });
  assert.deepEqual(await api.capabilities({}), { fileUpdate: false, backupUpdate: false, partsInsert: false });
  assert.equal(h.calls.some(([sql]) => /OWNER|SUPERUSER|SET ROLE .*owner/i.test(sql)), false);
});

test('verification privilege failures are surfaced as a block, not bypassed', async () => {
  const storedHash = crypto.createHash('sha256').update('x').digest('hex');
  const h = harness(sql => {
    if (sql.startsWith('SELECT id,bucket,object_key')) return { rows: [{ id, bucket: 'haushaltsapp-receipts', object_key: `v1/${id}`, size_bytes: '1', ciphertext_sha256: storedHash, state: 'pending' }] };
    if (sql.startsWith('UPDATE')) throw Object.assign(new Error('permission denied'), { code: '42501' });
    return { rows: [] };
  });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore: { async putIfAbsent() { return { created: true, same: false }; }, async read() { return Buffer.from('x'); } }, authenticate: async () => 'synthetic_A' });
  await assert.rejects(api.verifyFile({}, id), { status: 503 });
});
