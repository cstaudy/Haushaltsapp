'use strict';

// Explicitly guarded preparation for a synthetic dev-cloud-storage upload.
// This script is intentionally not part of the normal test suite and never
// deletes an object automatically.
const crypto = require('node:crypto');
const { databasePoolOptions } = require('../backend/cloud-storage/postgres.cjs');

const required = [
  'DATABASE_URL',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_ENDPOINT_URL_S3',
  'AWS_REGION',
];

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
    try {
      s3 = require('@aws-sdk/client-s3');
    } catch {
      blocked('install the already-approved S3-compatible client in this branch before the separately approved run');
    }
    if (s3) {
      (async () => {
        const pool = new (require('pg').Pool)(databasePoolOptions(process.env));
        const body = Buffer.from(`synthetic-neon-cloud-storage:${crypto.randomUUID()}`);
        const digest = crypto.createHash('sha256').update(body).digest('hex');
        const key = `v1/synthetic-${crypto.randomUUID()}`;
        const client = new s3.S3Client({
          region: process.env.AWS_REGION,
          endpoint: process.env.AWS_ENDPOINT_URL_S3,
          forcePathStyle: true,
          credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY },
        });
        try {
          await pool.query('SELECT 1');
          await client.send(new s3.PutObjectCommand({ Bucket: 'haushaltsapp-receipts', Key: key, Body: body, Metadata: { sha256: digest }, IfNoneMatch: '*' }));
          const result = await client.send(new s3.GetObjectCommand({ Bucket: 'haushaltsapp-receipts', Key: key }));
          const received = Buffer.from(await result.Body.transformToByteArray());
          const receivedDigest = crypto.createHash('sha256').update(received).digest('hex');
          if (receivedDigest !== digest || received.length !== body.length) throw new Error('stored synthetic bytes failed verification');
          console.log(`PASS: synthetic object uploaded and read back; key prefix=${key.slice(0, 3)}`);
        } finally {
          await pool.end();
          // Deliberately no DeleteObject: cleanup requires a separate explicit action.
        }
      })().catch(error => {
        console.error(`FAIL: synthetic upload verification failed: ${error.message}`);
        process.exitCode = 1;
      });
    }
  }
}
