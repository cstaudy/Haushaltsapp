'use strict';

// Persistent, branch-scoped adapter for the explicitly approved synthetic test.
// It never elevates to the database owner and never invents verification rights.
const crypto = require('node:crypto');
const { createCloudStoragePool } = require('./postgres.cjs');
const { backupManifestSha256 } = require('./backup-manifest.cjs');

const BUCKETS = Object.freeze({ backup: 'haushaltsapp-backups', receipt: 'haushaltsapp-receipts', document: 'haushaltsapp-documents' });
const MAX_BYTES = 4 * 1024 * 1024 * 1024;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HASH = /^[0-9a-f]{64}$/;

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function validId(value) { return typeof value === 'string' && ID.test(value); }
function validUuid(value) { return typeof value === 'string' && UUID.test(value); }
function validHash(value) { return typeof value === 'string' && HASH.test(value); }
function validSize(value) { return Number.isSafeInteger(value) && value >= 1 && value <= MAX_BYTES; }
function body(value) {
  if (Buffer.isBuffer(value)) return Buffer.from(value);
  if (value instanceof Uint8Array) return Buffer.from(value);
  fail('Binary payload required');
}
function sha256(value) { return crypto.createHash('sha256').update(body(value)).digest('hex'); }
function bucketFor(kind) { if (!Object.hasOwn(BUCKETS, kind)) fail('Invalid storage kind'); return BUCKETS[kind]; }

function createPersistentCloudStorage({ env = process.env, enabled = false, pool, authenticate, objectStore } = {}) {
  if (enabled !== true) fail('Persistent cloud storage disabled', 503);
  if (typeof authenticate !== 'function') fail('Server authentication is required', 503);
  if (!objectStore || typeof objectStore.putIfAbsent !== 'function' || typeof objectStore.read !== 'function') fail('Object store is required', 503);
  const db = pool || createCloudStoragePool({ env, enabled: true });

  async function actorFor(request) {
    const actor = await authenticate(request);
    if (!validId(actor)) fail('Authentication required', 401);
    return actor;
  }
  async function withActor(request, work) {
    const actor = await actorFor(request);
    const client = await db.connect();
    let discard = false;
    try {
      await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await client.query('SET LOCAL ROLE haushaltsapp_cloud_runtime');
      await client.query("SELECT set_config('haushaltsapp.actor_id', $1, true)", [actor]);
      const result = await work(client, actor);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch (_) { discard = true; }
      throw error;
    } finally {
      client.release(discard);
    }
  }
  function mapPrivilegeError(error) {
    if (error?.code === '42501') {
      const mapped = Object.assign(new Error('Cloud verification privilege is not granted to the runtime role'), { status: 503, code: error.code, causeMessage: error.message });
      throw mapped;
    }
    throw error;
  }
  async function capabilities(request) {
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT
        has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.file_objects','owner_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.file_objects','kind','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.file_objects','size_bytes','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.file_objects','ciphertext_sha256','INSERT') AS file_insert,
        has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','owner_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','request_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','format_version','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','manifest_version','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','manifest_sha256','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','ciphertext_sha256','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','expected_parts','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_sets','expected_bytes','INSERT') AS backup_insert,
        has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_parts','owner_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_parts','backup_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_parts','part_index','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_parts','object_id','INSERT')
          AND has_column_privilege('haushaltsapp_cloud_runtime','cloud_storage.backup_parts','kind','INSERT') AS parts_insert,
        has_function_privilege('haushaltsapp_cloud_runtime','cloud_storage.verify_file(uuid)','EXECUTE') AS verify_file_function,
        has_function_privilege('haushaltsapp_cloud_runtime','cloud_storage.complete_backup(uuid,text,integer,bigint)','EXECUTE') AS complete_backup_function`);
      return Object.freeze({
        fileInsert: rows[0]?.file_insert === true,
        backupInsert: rows[0]?.backup_insert === true,
        partsInsert: rows[0]?.parts_insert === true,
        verifyFileFunction: rows[0]?.verify_file_function === true,
        completeBackupFunction: rows[0]?.complete_backup_function === true,
      });
    });
  }
  async function registerPrivateFile(request, { kind, sizeBytes, ciphertextSha256 } = {}) {
    if (!['receipt', 'document'].includes(kind) || !validSize(sizeBytes) || !validHash(ciphertextSha256)) fail('Invalid file metadata');
    return withActor(request, async (client, actor) => {
      const { rows } = await client.query(`INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256)
        VALUES ($1,$2,$3,$4) RETURNING id,kind,bucket,object_key,size_bytes,ciphertext_sha256,state`, [actor, kind, sizeBytes, ciphertextSha256]);
      const row = rows[0];
      if (!row || !validUuid(row.id) || row.owner_id && row.owner_id !== actor || row.kind !== kind || row.bucket !== bucketFor(kind) || row.object_key !== `v1/${row.id}` || row.state !== 'pending') fail('Unexpected file metadata result', 500);
      return { id: row.id, bucket: row.bucket, key: row.object_key, sizeBytes: Number(row.size_bytes), ciphertextSha256: row.ciphertext_sha256, state: row.state };
    });
  }
  async function pendingFile(request, id) {
    if (!validUuid(id)) fail('Invalid object ID');
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT id,bucket,object_key,size_bytes,ciphertext_sha256,state FROM cloud_storage.file_objects
        WHERE id=$1 AND state='pending'`, [id]);
      const row = rows[0];
      if (!row) fail('Pending object not available', 404);
      if (row.bucket !== BUCKETS.receipt && row.bucket !== BUCKETS.document || row.object_key !== `v1/${id}` || !validSize(Number(row.size_bytes)) || !validHash(row.ciphertext_sha256)) fail('Unexpected pending object', 500);
      return { id, bucket: row.bucket, key: row.object_key, sizeBytes: Number(row.size_bytes), ciphertextSha256: row.ciphertext_sha256 };
    });
  }
  async function uploadFile(request, { id, ciphertext } = {}) {
    const file = await pendingFile(request, id);
    const bytes = body(ciphertext);
    if (bytes.length !== file.sizeBytes || sha256(bytes) !== file.ciphertextSha256) fail('Upload checksum or size mismatch');
    const result = await objectStore.putIfAbsent(file.bucket, file.key, bytes);
    if (!result?.created && !result?.same) fail('Object already exists with different bytes', 409);
    return { id: file.id, state: 'pending', duplicate: !result.created };
  }
  async function verifyFile(request, id) {
    const file = await pendingFile(request, id);
    const stored = body(await objectStore.read(file.bucket, file.key));
    if (stored.length !== file.sizeBytes || sha256(stored) !== file.ciphertextSha256) fail('Stored object failed verification', 422);
    try {
      return await withActor(request, async client => {
        const { rows } = await client.query(`SELECT * FROM cloud_storage.verify_file($1)`, [id]);
        if (!rows[0] || rows[0].state !== 'verified') fail('File verification did not commit', 409);
        return { id, bucket: rows[0].bucket, key: rows[0].object_key, state: rows[0].state };
      });
    } catch (error) { return mapPrivilegeError(error); }
  }
  async function prepareBackup(request, { requestId, manifestSha256, manifestVersion = 2, ciphertextSha256, expectedParts, expectedBytes } = {}) {
    if (!validId(requestId) || !validHash(manifestSha256) || !validHash(ciphertextSha256) || !Number.isSafeInteger(manifestVersion) || ![1, 2].includes(manifestVersion) || !Number.isSafeInteger(expectedParts) || expectedParts < 1 || expectedParts > 512 || !validSize(expectedBytes)) fail('Invalid backup metadata');
    return withActor(request, async (client, actor) => {
      const args = [actor, requestId, manifestVersion, manifestSha256, ciphertextSha256, expectedParts, expectedBytes];
      const created = await client.query(`INSERT INTO cloud_storage.backup_sets(owner_id,request_id,format_version,manifest_version,manifest_sha256,ciphertext_sha256,expected_parts,expected_bytes)
        VALUES ($1,$2,4,$3,$4,$5,$6,$7) ON CONFLICT(owner_id,request_id) DO NOTHING RETURNING id,state`, args);
      if (created.rows.length) return { id: created.rows[0].id, state: created.rows[0].state, manifestVersion, duplicate: false };
      const existing = await client.query(`SELECT id,state,manifest_version,manifest_sha256,ciphertext_sha256,expected_parts,expected_bytes FROM cloud_storage.backup_sets WHERE owner_id=$1 AND request_id=$2`, args.slice(0, 2));
      const row = existing.rows[0];
      if (!row || !validUuid(row.id) || Number(row.manifest_version) !== manifestVersion || row.manifest_sha256 !== manifestSha256 || row.ciphertext_sha256 !== ciphertextSha256 || Number(row.expected_parts) !== expectedParts || Number(row.expected_bytes) !== expectedBytes) fail('Backup request conflict', 409);
      return { id: row.id, state: row.state, manifestVersion: Number(row.manifest_version), duplicate: true };
    });
  }
  async function backupFor(request, backupId) {
    if (!validUuid(backupId)) fail('Invalid backup ID');
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT id,manifest_version,manifest_sha256,ciphertext_sha256,expected_parts,expected_bytes,state FROM cloud_storage.backup_sets WHERE id=$1`, [backupId]);
      const row = rows[0];
      if (!row) fail('Backup not available', 404);
      return { id: row.id, manifestVersion: Number(row.manifest_version), manifestSha256: row.manifest_sha256, ciphertextSha256: row.ciphertext_sha256 || null, expectedParts: Number(row.expected_parts), expectedBytes: Number(row.expected_bytes), state: row.state };
    });
  }
  async function uploadBackupPart(request, { backupId, partIndex, ciphertext } = {}) {
    if (!Number.isSafeInteger(partIndex) || partIndex < 0 || partIndex >= 512) fail('Invalid backup part');
    const bytes = body(ciphertext);
    if (!validSize(bytes.length)) fail('Invalid backup part size');
    const backup = await backupFor(request, backupId);
    if (backup.state !== 'pending' || partIndex >= backup.expectedParts) fail('Backup is not accepting this part', 409);
    const digest = sha256(bytes);
    return withActor(request, async (client, actor) => {
      const existing = await client.query(`SELECT f.id,f.size_bytes,f.ciphertext_sha256,f.bucket,f.object_key
        FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id=p.object_id AND f.owner_id=p.owner_id
        WHERE p.backup_id=$1 AND p.part_index=$2`, [backupId, partIndex]);
      if (existing.rows[0]) {
        const row = existing.rows[0];
        if (Number(row.size_bytes) !== bytes.length || row.ciphertext_sha256 !== digest) fail('Backup part reused with different bytes', 409);
        return { index: partIndex, objectId: row.id, bucket: row.bucket, key: row.object_key, duplicate: true };
      }
      const file = await client.query(`INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256)
        VALUES ($1,'backup',$2,$3) RETURNING id,bucket,object_key`, [actor, bytes.length, digest]);
      const row = file.rows[0];
      const stored = await objectStore.putIfAbsent(row.bucket, row.object_key, bytes);
      if (!stored?.created && !stored?.same) fail('Backup object path collision', 409);
      await client.query(`INSERT INTO cloud_storage.backup_parts(owner_id,backup_id,part_index,object_id,kind)
        VALUES ($1,$2,$3,$4,'backup')`, [actor, backupId, partIndex, row.id]);
      return { index: partIndex, objectId: row.id, bucket: row.bucket, key: row.object_key, duplicate: false };
    }).catch(mapPrivilegeError);
  }
  async function verifiedFile(request, id) {
    if (!validUuid(id)) fail('Invalid object ID');
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT id,bucket,object_key,size_bytes,ciphertext_sha256,state
        FROM cloud_storage.file_objects WHERE id=$1 AND state='verified'`, [id]);
      const row = rows[0];
      if (!row) fail('Object not available', 404);
      return { id, bucket: row.bucket, key: row.object_key, sizeBytes: Number(row.size_bytes), ciphertextSha256: row.ciphertext_sha256 };
    });
  }
  async function downloadFile(request, id) {
    const file = await verifiedFile(request, id);
    const stored = body(await objectStore.read(file.bucket, file.key));
    if (stored.length !== file.sizeBytes || sha256(stored) !== file.ciphertextSha256) fail('Stored object failed verification', 422);
    return stored;
  }
  async function prepareRestore(request, backupId) {
    const backup = await backupFor(request, backupId);
    if (backup.state !== 'complete') fail('Backup not complete', 409);
    return Object.freeze({ id: backup.id, parts: backup.expectedParts, bytes: backup.expectedBytes });
  }
  async function listBackups(request) {
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT id,manifest_version,manifest_sha256,ciphertext_sha256,expected_parts,expected_bytes,state,created_at,completed_at
        FROM cloud_storage.backup_sets ORDER BY created_at DESC`);
      return rows.map(row => Object.freeze({
        id: row.id,
        manifestVersion: Number(row.manifest_version),
        manifestSha256: row.manifest_sha256,
        ciphertextSha256: row.ciphertext_sha256 || null,
        expectedParts: Number(row.expected_parts),
        expectedBytes: Number(row.expected_bytes),
        state: row.state,
        createdAt: row.created_at,
        completedAt: row.completed_at,
        bytes: Number(row.expected_bytes),
      }));
    });
  }
  async function storageUsage(request) {
    return withActor(request, async client => {
      const { rows } = await client.query(`SELECT coalesce(sum(f.size_bytes),0)::bigint AS bytes, count(*)::bigint AS objects
        FROM cloud_storage.file_objects f WHERE f.owner_id=current_setting('haushaltsapp.actor_id', true) AND f.state='verified'`);
      return { bytes: Number(rows[0]?.bytes || 0), objects: Number(rows[0]?.objects || 0) };
    });
  }
  async function downloadBackupPart(request, backupId, partIndex) {
    if (!Number.isSafeInteger(partIndex) || partIndex < 0) fail('Invalid backup part');
    const backup = await backupFor(request, backupId);
    if (backup.state !== 'complete') fail('Backup not complete', 409);
    const part = await withActor(request, async client => {
      const { rows } = await client.query(`SELECT f.id,f.bucket,f.object_key,f.size_bytes,f.ciphertext_sha256
        FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id=p.object_id AND f.owner_id=p.owner_id
        WHERE p.backup_id=$1 AND p.part_index=$2`, [backupId, partIndex]);
      if (!rows[0]) fail('Backup part not available', 404);
      if (rows[0].bucket !== BUCKETS.backup || rows[0].object_key !== `v1/${rows[0].id}` || !validHash(rows[0].ciphertext_sha256)) fail('Unexpected backup locator', 500);
      return { bucket: rows[0].bucket, key: rows[0].object_key, sizeBytes: Number(rows[0].size_bytes), ciphertextSha256: rows[0].ciphertext_sha256 };
    });
    const stored = body(await objectStore.read(part.bucket, part.key));
    if (stored.length !== part.sizeBytes || sha256(stored) !== part.ciphertextSha256) fail('Stored backup part failed verification', 422);
    return stored;
  }
  async function completeBackup(request, backupId, manifestParts) {
    const backup = await backupFor(request, backupId);
    if (backup.state !== 'pending') return { id: backup.id, state: backup.state };
    if (!Array.isArray(manifestParts) || manifestParts.length !== backup.expectedParts) fail('Backup manifest incomplete', 409);
    try {
      return await withActor(request, async client => {
        const { rows } = await client.query(`SELECT p.part_index,f.id,f.bucket,f.object_key,f.size_bytes,f.ciphertext_sha256
          FROM cloud_storage.backup_parts p JOIN cloud_storage.file_objects f ON f.id=p.object_id AND f.owner_id=p.owner_id
          WHERE p.backup_id=$1 ORDER BY p.part_index`, [backupId]);
        if (rows.length !== backup.expectedParts || rows.some((row, index) => {
          const expected = manifestParts[index];
          return Number(row.part_index) !== index || !expected || expected.index !== index || row.bucket !== BUCKETS.backup || row.object_key !== `v1/${row.id}` || Number(expected.sizeBytes) !== Number(row.size_bytes) || expected.ciphertextSha256 !== row.ciphertext_sha256 || !validHash(row.ciphertext_sha256);
        })) fail('Backup incomplete or manifest mismatch', 409);
        let total = 0;
        const ciphertextHash = crypto.createHash('sha256');
        for (const row of rows) {
          const stored = body(await objectStore.read(row.bucket, row.object_key));
          if (stored.length !== Number(row.size_bytes) || sha256(stored) !== row.ciphertext_sha256) fail('Stored backup part failed verification', 422);
          ciphertextHash.update(stored);
          total += stored.length;
        }
        if (total !== backup.expectedBytes || backupManifestSha256(manifestParts, backup.manifestVersion) !== backup.manifestSha256) fail('Backup manifest or byte total mismatch', 422);
        if (backup.ciphertextSha256 && ciphertextHash.digest('hex') !== backup.ciphertextSha256) fail('Backup ciphertext checksum mismatch', 422);
        const updated = await client.query(`SELECT * FROM cloud_storage.complete_backup($1,$2,$3,$4)`, [backupId, backup.manifestSha256, backup.expectedParts, backup.expectedBytes]);
        if (!updated.rows[0] || updated.rows[0].state !== 'complete') fail('Backup completion did not commit', 409);
        return { id: backupId, state: 'complete', parts: rows.length };
      });
    } catch (error) { return mapPrivilegeError(error); }
  }
  async function close() { if (!pool && db && typeof db.end === 'function') await db.end(); }
  return Object.freeze({ capabilities, registerPrivateFile, uploadFile, verifyFile, prepareBackup, backupFor, listBackups, storageUsage, uploadBackupPart, completeBackup, downloadFile, prepareRestore, downloadBackupPart, close });
}

module.exports = Object.freeze({ BUCKETS, MAX_BYTES, createPersistentCloudStorage });
