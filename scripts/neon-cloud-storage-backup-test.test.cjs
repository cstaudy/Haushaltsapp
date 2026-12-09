'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { NEON_TARGET, validateNeonTargets } = require('../backend/cloud-storage/postgres.cjs');

const source = fs.readFileSync(path.join(__dirname, 'neon-cloud-storage-backup-test.cjs'), 'utf8');

test('approved Neon flow uses the persistent API and pinned target checks', () => {
  assert.match(source, /validateNeonTargets\(process\.env\)/);
  assert.match(source, /prepareBackup\(/);
  assert.doesNotMatch(source, /api\.beginBackup\(/);
  assert.ok(source.indexOf('validateNeonTargets(process.env)') < source.indexOf("require.resolve('@aws-sdk/client-s3'"));
  assert.match(source, /CLOUD_STORAGE_BRANCH_ID/);
  assert.match(source, /restorePool = new Pool/);
  assert.match(source, /restoreApi\.prepareRestore/);
  assert.match(source, /recoveryKey/);
  assert.match(source, /bytesBase64/);
  assert.match(source, /receipts:/);
  assert.match(source, /documents:/);
  assert.match(source, /crypto\.randomUUID\(\)/);
});

test('S3 client resolves from the backend dependency tree, not scripts/node_modules', () => {
  const backendDir = path.resolve(__dirname, '../backend');
  const s3 = require(require.resolve('@aws-sdk/client-s3', { paths: [backendDir] }));
  assert.equal(typeof s3.S3Client, 'function');
});

test('target regression rejects non-approved Neon destinations without network access', () => {
  const env = {
    NEON_PROJECT_ID: NEON_TARGET.projectId,
    CLOUD_STORAGE_BRANCH_ID: NEON_TARGET.branchId,
    DATABASE_URL: `postgresql://synthetic:synthetic@${NEON_TARGET.databaseHost}/haushaltsapp`,
    AWS_ENDPOINT_URL_S3: NEON_TARGET.storageEndpoint,
    AWS_REGION: NEON_TARGET.region,
  };
  assert.equal(validateNeonTargets(env), true);
  assert.throws(() => validateNeonTargets({ ...env, DATABASE_URL: 'postgresql://synthetic:synthetic@wrong.neon.tech/haushaltsapp' }), /Unexpected Neon PostgreSQL host/);
  assert.throws(() => validateNeonTargets({ ...env, DATABASE_URL: `postgresql://synthetic:synthetic@${NEON_TARGET.databaseHost}/other-db` }), /Unexpected Neon database target/);
  assert.throws(() => validateNeonTargets({ ...env, AWS_ENDPOINT_URL_S3: 'https://wrong.storage.neon.tech' }), /Unexpected Neon Object Storage endpoint/);
});
