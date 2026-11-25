'use strict';

// Guarded end-to-end preparation. It is deliberately not part of npm test.
// It performs no network operation unless both explicit run and approval flags
// are injected. It never deletes test objects automatically.
const crypto = require('node:crypto');
const path = require('node:path');
const { databasePoolOptions } = require('../backend/cloud-storage/postgres.cjs');
const { encryptBeforeTransfer, decryptForTest } = require('../backend/cloud-storage/encrypted-storage.cjs');
const { createPersistentCloudStorage } = require('../backend/cloud-storage/persistent.cjs');

const required = ['DATABASE_URL', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_ENDPOINT_URL_S3', 'AWS_REGION'];
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const fail = message => { throw new Error(message); };

function blocked(message) {
  console.error(`BLOCKED: ${message}`);
  process.exitCode = 2;
}

if (process.env.RUN_NEON_CLOUD_STORAGE_TEST !== '1' || process.env.NEON_CLOUD_STORAGE_TEST_APPROVED !== '1') {
  console.log('NOT_RUN: requires RUN_NEON_CLOUD_STORAGE_TEST=1 and NEON_CLOUD_STORAGE_TEST_APPROVED=1');
} else if (process.env.NODE_ENV === 'production') {
  blocked('production is never a valid target');
} else if (process.env.CLOUD_STORAGE_BRANCH !== 'dev-cloud-storage' || process.env.CLOUD_STORAGE_EXPERIMENTAL !== '1') {
  blocked('requires the isolated dev-cloud-storage branch and experimental flag');
} else {
  const missing = required.filter(name => !process.env[name]);
  if (missing.length) {
    blocked(`missing protected environment variables: ${missing.join(', ')}`);
  } else {
    let s3;
    try { s3 = require('@aws-sdk/client-s3'); } catch { blocked('the separately approved S3 client dependency is not installed'); }
    if (s3) {
      (async () => {
        const { Pool } = require(require.resolve('pg', { paths: [path.resolve(__dirname, '../backend')] }));
        const pool = new Pool(databasePoolOptions(process.env));
        const client = new s3.S3Client({
          region: process.env.AWS_REGION,
          endpoint: process.env.AWS_ENDPOINT_URL_S3,
          forcePathStyle: true,
          credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY },
        });
        const objects = new Map();
        const objectStore = {
          async putIfAbsent(bucket, key, body) {
            const bytes = Buffer.from(body);
            try {
              const old = await this.read(bucket, key);
              return { created: false, same: old.equals(bytes) };
            } catch (error) {
              if (error?.$metadata?.httpStatusCode !== 404 && error?.name !== 'NotFound' && error?.name !== 'NoSuchKey') throw error;
            }
            try {
              await client.send(new s3.PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, IfNoneMatch: '*' }));
            } catch (error) {
              if (error?.$metadata?.httpStatusCode !== 412 && error?.name !== 'PreconditionFailed') throw error;
              const old = await this.read(bucket, key);
              return { created: false, same: old.equals(bytes) };
            }
            objects.set(`${bucket}/${key}`, true);
            return { created: true, same: false };
          },
          async read(bucket, key) {
            const response = await client.send(new s3.GetObjectCommand({ Bucket: bucket, Key: key }));
            return Buffer.from(await response.Body.transformToByteArray());
          },
        };
        const api = createPersistentCloudStorage({ env: process.env, enabled: true, pool, authenticate: request => request.actor, objectStore });
        const key = await crypto.webcrypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const synthetic = {
          financial: { householdId: 'synthetic-household', entries: [{ amountCents: 12345, bookedOn: '2026-11-25', kind: 'expense' }] },
          receipt: Buffer.from('synthetic-receipt-pdf-bytes'),
          document: Buffer.from('synthetic-document-bytes'),
        };
        const encryptedReceipt = await encryptBeforeTransfer({ plaintext: synthetic.receipt, key, aad: 'receipt-v1' });
        const encryptedDocument = await encryptBeforeTransfer({ plaintext: synthetic.document, key, aad: 'document-v1' });
        const clearBackup = Buffer.from(JSON.stringify({ financial: synthetic.financial, receiptSha256: sha256(synthetic.receipt), documentSha256: sha256(synthetic.document) }));
        const encryptedBackup = await encryptBeforeTransfer({ plaintext: clearBackup, key, aad: 'backup-v1' });
        const request = { actor: 'synthetic_A' };
        const fileIds = [];

        try {
          await pool.query('SELECT 1');
          const capabilities = await api.capabilities(request);
          if (!capabilities.fileUpdate || !capabilities.backupUpdate || !capabilities.partsInsert) {
            const missing = Object.entries(capabilities).filter(([, value]) => !value).map(([name]) => name).join(',');
            throw Object.assign(new Error(`runtime role lacks verification privileges: ${missing}`), { status: 503 });
          }
          for (const [kind, encrypted] of [['receipt', encryptedReceipt], ['document', encryptedDocument]]) {
            const file = await api.registerPrivateFile(request, { kind, sizeBytes: encrypted.ciphertext.length, ciphertextSha256: encrypted.ciphertextSha256 });
            fileIds.push(file.id);
            await api.uploadFile(request, { id: file.id, ciphertext: encrypted.ciphertext });
            await api.verifyFile(request, file.id);
            const stored = await api.downloadFile(request, file.id);
            if (sha256(stored) !== encrypted.ciphertextSha256) fail(`${kind} stored SHA-256 mismatch`);
            if (!stored.equals(encrypted.ciphertext)) fail(`${kind} stored bytes mismatch`);
          }

          const midpoint = Math.ceil(encryptedBackup.ciphertext.length / 2);
          const parts = [encryptedBackup.ciphertext.subarray(0, midpoint), encryptedBackup.ciphertext.subarray(midpoint)];
          const partMetadata = parts.map((part, index) => ({ index, sizeBytes: part.length, ciphertextSha256: sha256(part) }));
          const manifestSha256 = sha256(Buffer.from(JSON.stringify(partMetadata)));
          const backup = await api.beginBackup(request, { requestId: 'synthetic-backup', manifestSha256, expectedParts: parts.length, expectedBytes: encryptedBackup.ciphertext.length });
          const incomplete = await api.beginBackup(request, { requestId: 'synthetic-incomplete', manifestSha256, expectedParts: parts.length, expectedBytes: encryptedBackup.ciphertext.length });
          await assertRejected(() => api.completeBackup(request, incomplete.id), 'incomplete backup');
          await api.uploadBackupPart(request, { backupId: backup.id, partIndex: 0, ciphertext: parts[0] });
          await api.uploadBackupPart(request, { backupId: backup.id, partIndex: 1, ciphertext: parts[1] });
          await api.completeBackup(request, backup.id, partMetadata);
          const restoredCiphertext = Buffer.concat([await api.downloadBackupPart(request, backup.id, 0), await api.downloadBackupPart(request, backup.id, 1)]);
          const restored = await decryptForTest({ ciphertext: restoredCiphertext, key, aad: 'backup-v1', nonce: encryptedBackup.nonce });
          if (!restored.equals(clearBackup)) fail('restored backup differs byte-for-byte from original');

          const tampered = await api.registerPrivateFile(request, { kind: 'document', sizeBytes: encryptedDocument.ciphertext.length, ciphertextSha256: encryptedDocument.ciphertextSha256 });
          await assertRejected(() => api.uploadFile(request, { id: tampered.id, ciphertext: Buffer.from('wrong') }), 'manipulated upload');
          await assertRejected(() => api.prepareRestore({ actor: 'synthetic_B' }, backup.id), 'foreign user access');
          const wrongKey = await crypto.webcrypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['decrypt']);
          await assertRejected(() => decryptForTest({ ciphertext: restoredCiphertext, key: wrongKey, nonce: encryptedBackup.nonce, aad: 'backup-v1' }), 'wrong key');
          console.log(`PASS: synthetic encrypted backup flow completed; objects=${objects.size}; no automatic deletion performed`);
        } finally {
          await api.close();
          await pool.end();
        }
      })().catch(error => {
        const status = error?.status === 503 ? 'BLOCKED' : 'FAIL';
        console.error(`${status}: synthetic Neon backup flow failed: ${error.message}`);
        process.exitCode = status === 'BLOCKED' ? 2 : 1;
      });
    }
  }
}

async function assertRejected(operation, label) {
  try { await operation(); } catch { return; }
  fail(`${label} was accepted`);
}
