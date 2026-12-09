import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudBackupHttpTransport } from './cloudBackupHttpTransport.mjs';

test('mobile cloud transport sends version 2 metadata and exposes progress', async () => {
  const calls = []; const progress = [];
  const fetchImpl = async (url, options = {}) => { calls.push([url, options]); if (options.method === 'POST' && url.endsWith('/cloud/backups')) return { ok: true, async json() { return { id: '12345678-1234-1234-1234-123456789abc' }; } }; if (url.endsWith('/parts')) return { ok: true, async json() { return {}; } }; if (url.endsWith('/complete')) return { ok: true, async json() { return { state: 'complete' }; } }; throw new Error('unexpected request'); };
  const transport = createCloudBackupHttpTransport({ baseUrl: 'http://test', requestProvider: () => ({ Authorization: 'Bearer synthetic' }), fetchImpl, partSize: 2 });
  const result = await transport.upload({ owner: 'user_A', ciphertext: new Uint8Array([1, 2, 3]), ciphertextSha256: 'a'.repeat(64), onProgress: value => progress.push(value) });
  const prepareBody = JSON.parse(calls[0][1].body);
  assert.equal(result.state, 'complete'); assert.equal(progress.at(-1).uploadedBytes, 3); assert.match(prepareBody.requestId, /^mobile-[0-9a-f]{32}$/); assert.equal(prepareBody.manifestVersion, 2); assert.equal(prepareBody.ciphertextSha256, 'a'.repeat(64)); assert.equal(calls[0][1].headers.Authorization, 'Bearer synthetic');
});
