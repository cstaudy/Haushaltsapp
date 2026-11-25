'use strict';

const crypto = require('node:crypto');
const { subtle } = crypto.webcrypto;
const BUCKETS = Object.freeze({ backup: 'haushaltsapp-backups', receipt: 'haushaltsapp-receipts', document: 'haushaltsapp-documents' });
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const HASH = /^[0-9a-f]{64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_BYTES = 64 * 1024 * 1024;
const encoder = new TextEncoder();

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function bytes(value) {
  if (Buffer.isBuffer(value)) return Buffer.from(value);
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (value instanceof ArrayBuffer) return Buffer.from(new Uint8Array(value));
  fail('Binary payload required');
}
function validId(value) { return typeof value === 'string' && ID.test(value); }
function validHash(value) { return typeof value === 'string' && HASH.test(value); }
function validUuid(value) { return typeof value === 'string' && UUID.test(value); }
function validSize(value, max = MAX_BYTES) { return Number.isSafeInteger(value) && value >= 1 && value <= max; }
async function sha256(value) { return crypto.createHash('sha256').update(bytes(value)).digest('hex'); }
function bucketFor(kind) { if (!Object.hasOwn(BUCKETS, kind)) fail('Invalid storage kind'); return BUCKETS[kind]; }
function objectKey(id) { return `v1/${id}`; }

async function encryptBeforeTransfer({ plaintext, key, aad = 'haushaltsapp-cloud-storage-v1' } = {}) {
  const clear = bytes(plaintext);
  if (!validSize(clear.length)) fail('Plaintext exceeds storage limit');
  if (!key || key.type !== 'secret') fail('AES-GCM key required');
  const nonce = Buffer.from(crypto.webcrypto.getRandomValues(new Uint8Array(12)));
  const aadBytes = encoder.encode(aad);
  const ciphertext = Buffer.from(await subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: aadBytes, tagLength: 128 }, key, clear));
  return Object.freeze({ version: 1, nonce, aad: Buffer.from(aadBytes), plaintextBytes: clear.length, ciphertext, ciphertextSha256: await sha256(ciphertext) });
}

async function decryptForTest({ ciphertext, key, nonce, aad = 'haushaltsapp-cloud-storage-v1' } = {}) {
  return Buffer.from(await subtle.decrypt({ name: 'AES-GCM', iv: bytes(nonce), additionalData: encoder.encode(aad), tagLength: 128 }, key, bytes(ciphertext)));
}

function createEncryptedStorageAdapter({ enabled = false, authenticate, objectStore, maxBytes = MAX_BYTES } = {}) {
  if (enabled !== true) fail('Encrypted cloud storage disabled', 503);
  if (typeof authenticate !== 'function' || !objectStore || typeof objectStore.putIfAbsent !== 'function' || typeof objectStore.read !== 'function') fail('Invalid storage dependencies', 503);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_BYTES) fail('Invalid storage limit');
  const files = new Map();
  const fileRequests = new Map();
  const backups = new Map();
  const backupRequests = new Map();

  async function actorFor(request) {
    const actor = await authenticate(request);
    if (!validId(actor)) fail('Authentication required', 401);
    return actor;
  }
  function fileFor(actor, id) {
    const file = files.get(id);
    if (!file || file.ownerId !== actor) fail('Object not available', 404);
    return file;
  }
  function backupFor(actor, id) {
    const backup = backups.get(id);
    if (!backup || backup.ownerId !== actor) fail('Backup not available', 404);
    return backup;
  }
  async function beginFile(request, { kind, requestId, ciphertextSha256, expectedBytes } = {}) {
    const actor = await actorFor(request);
    if (!['receipt', 'document'].includes(kind) || !validId(requestId) || !validHash(ciphertextSha256) || !validSize(expectedBytes, maxBytes)) fail('Invalid upload metadata');
    const requestKey = `${actor}:${requestId}`;
    const existing = fileRequests.get(requestKey);
    if (existing) {
      if (existing.ciphertextSha256 !== ciphertextSha256 || existing.expectedBytes !== expectedBytes || existing.kind !== kind) fail('Upload request reused with different metadata', 409);
      return { ...existing, duplicate: true };
    }
    const id = crypto.randomUUID();
    const record = { id, ownerId: actor, kind, bucket: bucketFor(kind), key: objectKey(id), requestId, expectedBytes, ciphertextSha256, state: 'pending' };
    files.set(id, record); fileRequests.set(requestKey, record);
    return { id, bucket: record.bucket, key: record.key, state: record.state, duplicate: false };
  }
  async function uploadFile(request, { id, ciphertext } = {}) {
    const actor = await actorFor(request); const file = fileFor(actor, id); const body = bytes(ciphertext);
    if (file.kind === 'backup' || !validSize(body.length, maxBytes) || body.length !== file.expectedBytes) fail('Upload size mismatch');
    const actualHash = await sha256(body);
    if (actualHash !== file.ciphertextSha256) fail('Upload checksum mismatch');
    const result = await objectStore.putIfAbsent(file.bucket, file.key, body);
    if (!result?.created && !result?.same) fail('Object already exists', 409);
    return { id: file.id, state: file.state, duplicate: !result.created };
  }
  async function verifyFile(request, id) {
    const actor = await actorFor(request); const file = fileFor(actor, id); const stored = await objectStore.read(file.bucket, file.key);
    if (!stored) fail('Object upload incomplete', 409);
    const body = bytes(stored); if (body.length !== file.expectedBytes || await sha256(body) !== file.ciphertextSha256) fail('Stored object failed verification', 422);
    file.state = 'verified';
    return { id: file.id, bucket: file.bucket, key: file.key, state: file.state };
  }
  async function beginBackup(request, { requestId, manifestSha256, expectedParts, expectedBytes } = {}) {
    const actor = await actorFor(request);
    if (!validId(requestId) || !validHash(manifestSha256) || !Number.isSafeInteger(expectedParts) || expectedParts < 1 || expectedParts > 512 || !validSize(expectedBytes, maxBytes)) fail('Invalid backup metadata');
    const requestKey = `${actor}:${requestId}`; const existing = backupRequests.get(requestKey);
    if (existing) {
      if (existing.manifestSha256 !== manifestSha256 || existing.expectedParts !== expectedParts || existing.expectedBytes !== expectedBytes) fail('Backup request reused with different metadata', 409);
      return { id: existing.id, state: existing.state, duplicate: true };
    }
    const id = crypto.randomUUID(); const record = { id, ownerId: actor, requestId, manifestSha256, expectedParts, expectedBytes, state: 'pending', parts: new Map() };
    backups.set(id, record); backupRequests.set(requestKey, record); return { id, state: record.state, duplicate: false };
  }
  async function uploadBackupPart(request, { backupId, partIndex, ciphertext } = {}) {
    const actor = await actorFor(request); const backup = backupFor(actor, backupId); const body = bytes(ciphertext);
    if (!Number.isSafeInteger(partIndex) || partIndex < 0 || partIndex >= backup.expectedParts || !validSize(body.length, maxBytes)) fail('Invalid backup part');
    const existing = backup.parts.get(partIndex); const hash = await sha256(body);
    if (existing) {
      if (existing.ciphertextSha256 !== hash || existing.sizeBytes !== body.length) fail('Backup part reused with different bytes', 409);
      return { ...existing, duplicate: true };
    }
    const objectId = crypto.randomUUID(); const part = { index: partIndex, objectId, bucket: BUCKETS.backup, key: objectKey(objectId), sizeBytes: body.length, ciphertextSha256: hash, state: 'verified' };
    const result = await objectStore.putIfAbsent(part.bucket, part.key, body); if (!result?.created) fail('Backup object path collision', 409);
    backup.parts.set(partIndex, part); return { index: partIndex, objectId, state: part.state, duplicate: false };
  }
  async function completeBackup(request, backupId) {
    const actor = await actorFor(request); const backup = backupFor(actor, backupId); if (backup.state !== 'pending') return { id: backup.id, state: backup.state };
    const parts = [...backup.parts.values()].sort((a, b) => a.index - b.index);
    if (parts.length !== backup.expectedParts || parts.some((part, index) => part.index !== index)) fail('Backup incomplete', 409);
    let total = 0; for (const part of parts) { const body = await objectStore.read(part.bucket, part.key); if (!body || bytes(body).length !== part.sizeBytes || await sha256(body) !== part.ciphertextSha256) fail('Backup part failed verification', 422); total += part.sizeBytes; }
    if (total !== backup.expectedBytes) fail('Backup byte total mismatch', 422);
    const manifest = await sha256(Buffer.from(JSON.stringify(parts.map(({ index, sizeBytes, ciphertextSha256 }) => ({ index, sizeBytes, ciphertextSha256 })))));
    if (manifest !== backup.manifestSha256) fail('Backup manifest mismatch', 422);
    backup.state = 'complete'; return { id: backup.id, state: backup.state, parts: parts.length };
  }
  async function downloadFile(request, id) {
    const actor = await actorFor(request); const file = fileFor(actor, id); if (file.state !== 'verified') fail('Object not available', 404);
    const body = bytes(await objectStore.read(file.bucket, file.key)); if (body.length !== file.expectedBytes || await sha256(body) !== file.ciphertextSha256) fail('Stored object failed verification', 422);
    return Buffer.from(body);
  }
  async function prepareRestore(request, backupId) { const actor = await actorFor(request); const backup = backupFor(actor, backupId); if (backup.state !== 'complete') fail('Backup not complete', 409); return Object.freeze({ id: backup.id, parts: backup.expectedParts, bytes: backup.expectedBytes }); }
  async function downloadBackupPart(request, backupId, partIndex) { const actor = await actorFor(request); const backup = backupFor(actor, backupId); if (backup.state !== 'complete') fail('Backup not complete', 409); const part = backup.parts.get(partIndex); if (!part) fail('Backup part not available', 404); const body = bytes(await objectStore.read(part.bucket, part.key)); if (body.length !== part.sizeBytes || await sha256(body) !== part.ciphertextSha256) fail('Stored backup part failed verification', 422); return Buffer.from(body); }
  return Object.freeze({ beginFile, uploadFile, verifyFile, beginBackup, uploadBackupPart, completeBackup, downloadFile, prepareRestore, downloadBackupPart });
}

module.exports = Object.freeze({ BUCKETS, MAX_BYTES, encryptBeforeTransfer, decryptForTest, createEncryptedStorageAdapter });
