'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createCloudBackupHttpTransport } = require('../public-demo/cloud-backup-http-transport.js');

const id = '12345678-1234-1234-1234-123456789abc';
function response(data, ok = true, status = 200) { return { ok, status, async json() { return data; } }; }

test('browser cloud transport uses the authenticated HTTP contract and reassembles encrypted bytes', async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push([url, options]);
    if (url.endsWith('/cloud/backups') && options.method === 'POST') return response({ id, state: 'pending' }, true, 201);
    if (url.includes('/parts') && options.method === 'POST') return response({ index: 0 });
    if (url.endsWith('/complete')) return response({ id, state: 'complete' });
    if (url === '/cloud/backups') return response([{ id, state: 'complete', expectedParts: 1, expectedBytes: 3, bytes: 3 }]);
    if (url.endsWith('/parts/0')) return response({ ciphertextBase64: Buffer.from([1, 2, 3]).toString('base64') });
    throw new Error(`unexpected request ${url}`);
  };
  const bytes = new Uint8Array([1, 2, 3]);
  const transport = createCloudBackupHttpTransport({ requestProvider: () => ({ Authorization: 'Bearer synthetic-token' }), fetchImpl, partSize: 8 });
  const hash = 'a'.repeat(64);
  const uploaded = await transport.upload({ owner: 'user_A', ciphertext: bytes, ciphertextSha256: hash });
  assert.equal(uploaded.state, 'complete');
  assert.equal(calls[0][1].headers.Authorization, 'Bearer synthetic-token');
  const prepareBody = JSON.parse(calls[0][1].body);
  assert.equal(prepareBody.manifestVersion, 2);
  assert.equal(prepareBody.ciphertextSha256, hash);
  const partHash = crypto.createHash('sha256').update(bytes).digest('hex');
  const expectedManifest = crypto.createHash('sha256').update(`0:3:${partHash}`).digest('hex');
  assert.equal(prepareBody.manifestSha256, expectedManifest);
  const restored = await transport.download({ id });
  assert.deepEqual([...restored], [...bytes]);
  assert.equal(calls.some(([, options]) => JSON.stringify(options.body || '').includes('Bearer')), false);
});
