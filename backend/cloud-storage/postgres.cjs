'use strict';

const { Pool } = require('pg');

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }

function databasePoolOptions(env = process.env) {
  if (typeof env.DATABASE_URL !== 'string' || !env.DATABASE_URL) fail('DATABASE_URL is required');
  let url;
  try { url = new URL(env.DATABASE_URL); } catch { fail('Invalid PostgreSQL connection URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) fail('Invalid PostgreSQL connection URL');
  for (const key of [...url.searchParams.keys()]) if (key !== 'application_name') url.searchParams.delete(key);

  const sslMode = env.DATABASE_SSL;
  if (sslMode !== undefined && sslMode !== '' && sslMode !== 'true' && sslMode !== 'false') fail('Invalid DATABASE_SSL setting');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (sslMode === 'false' && (!local || env.NODE_ENV === 'production')) fail('Unencrypted PostgreSQL is allowed only for local non-production use');
  const ssl = sslMode === 'false' ? false : { rejectUnauthorized: true };
  if (ssl && env.DATABASE_SSL_CA) ssl.ca = env.DATABASE_SSL_CA;

  const max = Number(env.DB_POOL_MAX || 5);
  if (!Number.isSafeInteger(max) || max < 1 || max > 20) fail('Invalid DB_POOL_MAX setting');
  return { connectionString: url.toString(), max, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, ssl };
}

function createCloudStoragePool({ env = process.env, enabled = false } = {}) {
  if (enabled !== true || env.CLOUD_STORAGE_EXPERIMENTAL !== '1') fail('Cloud storage database disabled', 503);
  if (env.NODE_ENV === 'production') fail('Cloud storage database is disabled in production', 503);
  if (env.CLOUD_STORAGE_BRANCH !== 'dev-cloud-storage') fail('Cloud storage requires the dev-cloud-storage branch', 503);
  const pool = new Pool(databasePoolOptions(env));
  pool.on('error', error => console.error('cloud_storage_pool_error', error.message));
  return pool;
}

module.exports = Object.freeze({ databasePoolOptions, createCloudStoragePool });
