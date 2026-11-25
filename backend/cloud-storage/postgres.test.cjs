'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { databasePoolOptions, createCloudStoragePool } = require('./postgres.cjs');

const remote = 'postgresql://synthetic:synthetic@ep-test.eu-central-1.aws.neon.tech/haushaltsapp';

test('pool creation is disabled unless explicitly enabled for the test branch', () => {
  assert.throws(() => createCloudStoragePool({ env: { DATABASE_URL: remote } }), /disabled/);
  assert.throws(() => createCloudStoragePool({ enabled: true, env: { DATABASE_URL: remote, CLOUD_STORAGE_EXPERIMENTAL: '1', NODE_ENV: 'test', CLOUD_STORAGE_BRANCH: 'other' } }), /dev-cloud-storage/);
});

test('remote PostgreSQL always uses certificate verification and strips URL SSL overrides', () => {
  for (const suffix of ['', '?sslmode=disable', '?ssl=false&sslmode=no-verify&host=localhost']) {
    const options = databasePoolOptions({ DATABASE_URL: remote + suffix });
    assert.deepEqual(options.ssl, { rejectUnauthorized: true });
    assert.equal(new URL(options.connectionString).hostname, 'ep-test.eu-central-1.aws.neon.tech');
    assert.equal(new URL(options.connectionString).search, '');
  }
});

test('custom CA is preserved and plaintext remains local-only', () => {
  assert.equal(databasePoolOptions({ DATABASE_URL: remote, DATABASE_SSL_CA: 'synthetic-ca' }).ssl.ca, 'synthetic-ca');
  assert.throws(() => databasePoolOptions({ DATABASE_URL: remote, DATABASE_SSL: 'false' }), /local non-production/);
  assert.throws(() => databasePoolOptions({ DATABASE_URL: 'postgresql://x:x@localhost/db', DATABASE_SSL: 'false', NODE_ENV: 'production' }), /local non-production/);
  assert.equal(databasePoolOptions({ DATABASE_URL: 'postgresql://x:x@localhost/db', DATABASE_SSL: 'false', NODE_ENV: 'test' }).ssl, false);
});

test('invalid connection settings fail closed', () => {
  assert.throws(() => databasePoolOptions({}), /DATABASE_URL/);
  assert.throws(() => databasePoolOptions({ DATABASE_URL: 'not-a-url' }), /Invalid PostgreSQL/);
  assert.throws(() => databasePoolOptions({ DATABASE_URL: remote, DB_POOL_MAX: '21' }), /DB_POOL_MAX/);
});

test('enabled pool uses pg without connecting during construction', async () => {
  const pool = createCloudStoragePool({ enabled: true, env: { DATABASE_URL: remote, CLOUD_STORAGE_EXPERIMENTAL: '1', CLOUD_STORAGE_BRANCH: 'dev-cloud-storage', NODE_ENV: 'test' } });
  assert.equal(pool.options.ssl.rejectUnauthorized, true);
  await pool.end();
});
