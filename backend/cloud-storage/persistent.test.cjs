'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createPersistentCloudStorage } = require('./persistent.cjs');
const { backupManifestSha256 } = require('./backup-manifest.cjs');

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
  const h = harness(sql => sql.startsWith('SELECT\n        has_column_privilege') ? { rows: [{ file_insert: false, backup_insert: false, parts_insert: false, verify_file_function: false, complete_backup_function: false }] } : { rows: [] });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore, authenticate: async () => 'synthetic_A' });
  assert.deepEqual(await api.capabilities({}), { fileInsert: false, backupInsert: false, partsInsert: false, verifyFileFunction: false, completeBackupFunction: false });
  const sql = h.calls.find(([statement]) => statement.startsWith('SELECT\n        has_column_privilege'))[0];
  assert.match(sql, /file_objects','owner_id','INSERT'/);
  assert.match(sql, /backup_parts','object_id','INSERT'/);
  assert.match(sql, /backup_sets','manifest_version','INSERT'/);
  assert.match(sql, /backup_sets','ciphertext_sha256','INSERT'/);
  assert.doesNotMatch(sql, /has_table_privilege|UPDATE/);
  assert.equal(h.calls.some(([statement]) => /SUPERUSER|SET\s+(?:LOCAL\s+)?ROLE\s+owner\b|SET\s+ROLE\s+.*owner/i.test(statement)), false);
});

test('new backup rows bind the complete ciphertext hash while legacy rows stay readable', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, 'persistent.cjs'), 'utf8');
  assert.match(source, /INSERT INTO cloud_storage\.backup_sets[\s\S]*ciphertext_sha256/);
  assert.match(source, /backup\.ciphertextSha256/);
  assert.match(source, /if \(backup\.ciphertextSha256 &&/);
});

test('complete backup rejects a mismatched aggregate ciphertext hash before SQL completion', async () => {
  const partHash = crypto.createHash('sha256').update('x').digest('hex');
  const manifestParts = [{ index: 0, sizeBytes: 1, ciphertextSha256: partHash }];
  const h = harness(sql => {
    if (sql.startsWith('SELECT id,manifest_version,manifest_sha256')) {
      return { rows: [{ id, manifest_version: 2, manifest_sha256: backupManifestSha256(manifestParts, 2), ciphertext_sha256: 'b'.repeat(64), expected_parts: 1, expected_bytes: 1, state: 'pending' }] };
    }
    if (sql.startsWith('SELECT p.part_index')) {
      return { rows: [{ part_index: 0, id, bucket: 'haushaltsapp-backups', object_key: `v1/${id}`, size_bytes: '1', ciphertext_sha256: partHash }] };
    }
    if (sql.startsWith('SELECT * FROM cloud_storage.complete_backup')) throw new Error('SQL completion must not be reached');
    return { rows: [] };
  });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore, authenticate: async () => 'synthetic_A' });
  await assert.rejects(api.completeBackup({}, id, manifestParts), { status: 422 });
  assert.equal(h.calls.some(([sql]) => sql.startsWith('SELECT * FROM cloud_storage.complete_backup')), false);
  assert.equal(h.calls.some(([sql]) => sql === 'ROLLBACK'), true);
});

test('verification privilege failures are surfaced as a block, not bypassed', async () => {
  const storedHash = crypto.createHash('sha256').update('x').digest('hex');
  const h = harness(sql => {
    if (sql.startsWith('SELECT id,bucket,object_key')) return { rows: [{ id, bucket: 'haushaltsapp-receipts', object_key: `v1/${id}`, size_bytes: '1', ciphertext_sha256: storedHash, state: 'pending' }] };
    if (sql.startsWith('SELECT * FROM cloud_storage.verify_file')) throw Object.assign(new Error('permission denied'), { code: '42501' });
    return { rows: [] };
  });
  const api = createPersistentCloudStorage({ enabled: true, pool: h.pool, objectStore: { async putIfAbsent() { return { created: true, same: false }; }, async read() { return Buffer.from('x'); } }, authenticate: async () => 'synthetic_A' });
  await assert.rejects(api.verifyFile({}, id), { status: 503 });
});

test('database failure after object upload leaves an auditable orphan and never auto-deletes it', async () => {
  let putCount = 0;
  let deleteCount = 0;
  const h = harness(sql => {
    if (sql.startsWith('SELECT id,manifest_version,manifest_sha256')) return { rows: [{ id, manifest_version: 2, manifest_sha256: hash, expected_parts: 1, expected_bytes: 1, state: 'pending' }] };
    if (sql.startsWith('SELECT f.id,f.size_bytes')) return { rows: [] };
    if (sql.startsWith('INSERT INTO cloud_storage.file_objects')) return { rows: [{ id, bucket: 'haushaltsapp-backups', object_key: `v1/${id}` }] };
    if (sql.startsWith('INSERT INTO cloud_storage.backup_parts')) throw new Error('synthetic database failure');
    return { rows: [] };
  });
  const api = createPersistentCloudStorage({
    enabled: true,
    pool: h.pool,
    objectStore: {
      async putIfAbsent() { putCount += 1; return { created: true, same: false }; },
      async read() { return Buffer.from('x'); },
      async delete() { deleteCount += 1; },
    },
    authenticate: async () => 'synthetic_A',
  });
  await assert.rejects(api.uploadBackupPart({}, { backupId: id, partIndex: 0, ciphertext: Buffer.from('x') }), /synthetic database failure/);
  assert.equal(putCount, 1);
  assert.equal(deleteCount, 0);
  assert.equal(h.calls.some(([sql]) => sql === 'ROLLBACK'), true);
});

test('persistent backup requests use a unique owner-scoped request key for safe retries', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, 'persistent.cjs'), 'utf8');
  assert.match(source, /ON CONFLICT\(owner_id,request_id\) DO NOTHING/);
  assert.match(source, /putIfAbsent\(row\.bucket, row\.object_key, bytes\)/);
  assert.doesNotMatch(source, /DELETE FROM cloud_storage|objectStore\.delete/);
});
