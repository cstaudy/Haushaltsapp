'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {
  BUCKETS,
  encryptBeforeTransfer,
  decryptForTest,
  createEncryptedStorageAdapter,
} = require('./encrypted-storage.cjs');

const actor = request => request.actor;
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

function storeHarness() {
  const objects = new Map();
  const calls = [];
  return {
    calls,
    objects,
    objectStore: {
      async putIfAbsent(bucket, key, value) {
        calls.push(['put', bucket, key, Buffer.from(value)]);
        const objectKey = `${bucket}/${key}`;
        if (objects.has(objectKey)) return { created: false, same: objects.get(objectKey).equals(Buffer.from(value)) };
        objects.set(objectKey, Buffer.from(value));
        return { created: true, same: false };
      },
      async read(bucket, key) {
        calls.push(['read', bucket, key]);
        const value = objects.get(`${bucket}/${key}`);
        return value && Buffer.from(value);
      },
    },
  };
}

function manifest(parts) {
  return hash(Buffer.from(JSON.stringify(parts.map(({ index, sizeBytes, ciphertextSha256 }) => ({ index, sizeBytes, ciphertextSha256 })))));
}

test('storage is disabled by default and does not accept missing dependencies', () => {
  assert.throws(() => createEncryptedStorageAdapter(), /disabled/);
  assert.throws(() => createEncryptedStorageAdapter({ enabled: true }), /dependencies/);
});

test('AES-GCM encryption authenticates data and sends ciphertext only', async () => {
  const key = await crypto.webcrypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const clear = Buffer.from('synthetic household document');
  const encrypted = await encryptBeforeTransfer({ plaintext: clear, key });
  assert.notDeepEqual(encrypted.ciphertext, clear);
  assert.equal(encrypted.ciphertextSha256, hash(encrypted.ciphertext));
  assert.deepEqual(await decryptForTest({ ...encrypted, key }), clear);
});

test('file uploads use trusted identity, unique private paths, and are idempotent', async () => {
  const h = storeHarness();
  const api = createEncryptedStorageAdapter({ enabled: true, authenticate: actor, objectStore: h.objectStore, maxBytes: 1024 });
  const body = Buffer.from('encrypted-receipt');
  const metadata = { kind: 'receipt', requestId: 'request1', ciphertextSha256: hash(body), expectedBytes: body.length };
  const first = await api.beginFile({ actor: 'synthetic_A' }, metadata);
  const duplicate = await api.beginFile({ actor: 'synthetic_A' }, metadata);
  assert.equal(duplicate.id, first.id);
  assert.equal(duplicate.duplicate, true);
  assert.match(first.key, /^v1\/[0-9a-f-]{36}$/);
  assert.equal(first.bucket, BUCKETS.receipt);
  await api.uploadFile({ actor: 'synthetic_A' }, { id: first.id, ciphertext: body });
  const concurrent = await Promise.all([
    api.uploadFile({ actor: 'synthetic_A' }, { id: first.id, ciphertext: body }),
    api.uploadFile({ actor: 'synthetic_A' }, { id: first.id, ciphertext: body }),
  ]);
  assert.deepEqual(concurrent.map(result => result.duplicate), [true, true]);
  assert.equal((await api.verifyFile({ actor: 'synthetic_A' }, first.id)).state, 'verified');
  assert.deepEqual(await api.downloadFile({ actor: 'synthetic_A' }, first.id), body);
  await assert.rejects(api.downloadFile({ actor: 'synthetic_B' }, first.id), { status: 404 });
  await assert.rejects(api.beginFile({ actor: 'synthetic_A' }, { ...metadata, ciphertextSha256: hash(Buffer.from('other')) }), { status: 409 });
});

test('wrong size, checksum, and corrupted stored bytes fail closed', async () => {
  const h = storeHarness();
  const api = createEncryptedStorageAdapter({ enabled: true, authenticate: actor, objectStore: h.objectStore, maxBytes: 1024 });
  const body = Buffer.from('document');
  const file = await api.beginFile({ actor: 'synthetic_A' }, { kind: 'document', requestId: 'request2', ciphertextSha256: hash(body), expectedBytes: body.length });
  await assert.rejects(api.uploadFile({ actor: 'synthetic_A' }, { id: file.id, ciphertext: Buffer.from('tampered') }), { status: 400 });
  await api.uploadFile({ actor: 'synthetic_A' }, { id: file.id, ciphertext: body });
  h.objects.set(`${file.bucket}/${file.key}`, Buffer.from('corrupt'));
  await assert.rejects(api.verifyFile({ actor: 'synthetic_A' }, file.id), { status: 422 });
  assert.equal(h.calls.some(call => call[0] === 'delete'), false);
});

test('interrupted uploads remain unavailable and are never auto-deleted', async () => {
  const h = storeHarness();
  const api = createEncryptedStorageAdapter({ enabled: true, authenticate: actor, objectStore: h.objectStore });
  const body = Buffer.from('pending');
  const file = await api.beginFile({ actor: 'synthetic_A' }, { kind: 'document', requestId: 'request3', ciphertextSha256: hash(body), expectedBytes: body.length });
  await assert.rejects(api.verifyFile({ actor: 'synthetic_A' }, file.id), { status: 409 });
  await assert.rejects(api.downloadFile({ actor: 'synthetic_A' }, file.id), { status: 404 });
  assert.equal(h.calls.some(call => call[0] === 'delete'), false);
});

test('backup completion is atomic and requires every verified part and manifest', async () => {
  const h = storeHarness();
  const api = createEncryptedStorageAdapter({ enabled: true, authenticate: actor, objectStore: h.objectStore, maxBytes: 1024 });
  const parts = [Buffer.from('part-a'), Buffer.from('part-b')];
  const partMeta = parts.map((value, index) => ({ index, sizeBytes: value.length, ciphertextSha256: hash(value) }));
  const backup = await api.beginBackup({ actor: 'synthetic_A' }, { requestId: 'backup1', manifestSha256: manifest(partMeta), expectedParts: 2, expectedBytes: parts[0].length + parts[1].length });
  await api.uploadBackupPart({ actor: 'synthetic_A' }, { backupId: backup.id, partIndex: 0, ciphertext: parts[0] });
  await assert.rejects(api.completeBackup({ actor: 'synthetic_A' }, backup.id), { status: 409 });
  await api.uploadBackupPart({ actor: 'synthetic_A' }, { backupId: backup.id, partIndex: 1, ciphertext: parts[1] });
  assert.deepEqual(await api.completeBackup({ actor: 'synthetic_A' }, backup.id), { id: backup.id, state: 'complete', parts: 2 });
  assert.deepEqual(await api.prepareRestore({ actor: 'synthetic_A' }, backup.id), { id: backup.id, parts: 2, bytes: parts[0].length + parts[1].length });
  assert.deepEqual(await api.downloadBackupPart({ actor: 'synthetic_A' }, backup.id, 1), parts[1]);
  await assert.rejects(api.prepareRestore({ actor: 'synthetic_B' }, backup.id), { status: 404 });
});

test('backup integrity rejects altered stored bytes before completion', async () => {
  const h = storeHarness();
  const api = createEncryptedStorageAdapter({ enabled: true, authenticate: actor, objectStore: h.objectStore, maxBytes: 1024 });
  const part = Buffer.from('only-part');
  const meta = [{ index: 0, sizeBytes: part.length, ciphertextSha256: hash(part) }];
  const backup = await api.beginBackup({ actor: 'synthetic_A' }, { requestId: 'backup2', manifestSha256: manifest(meta), expectedParts: 1, expectedBytes: part.length });
  const uploaded = await api.uploadBackupPart({ actor: 'synthetic_A' }, { backupId: backup.id, partIndex: 0, ciphertext: part });
  h.objects.set(`${BUCKETS.backup}/v1/${uploaded.objectId}`, Buffer.from('altered'));
  await assert.rejects(api.completeBackup({ actor: 'synthetic_A' }, backup.id), { status: 422 });
  await assert.rejects(api.downloadBackupPart({ actor: 'synthetic_A' }, backup.id, 0), { status: 409 });
});
