import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';
import { createBrowserSha256Provider } from '../public-demo/backup-v4-browser-sha256.mjs';

const require = createRequire(import.meta.url);
const { create } = require('../public-demo/backup-v4-binary-manifest.js');
const provider = createBrowserSha256Provider({ chunkSize: 17 });
const blob = value => new Blob([value], { type: 'image/png' });
const groups = value => ({ photos: [{ id: 1, blob: blob(value) }], documents: [] });

test('incremental manifest hashes equal the legacy manifest for identical bytes', async () => {
  const incremental = create({ crypto: webcrypto, hashProvider: provider, hashMode: 'incremental' });
  const legacy = create({ crypto: webcrypto, hashMode: 'legacy-buffered' });
  assert.deepEqual(await incremental.build(groups('synthetic')), await legacy.build(groups('synthetic')));
});

test('incremental manifest never calls the source full-arrayBuffer method', async () => {
  const value = new Uint8Array(1025); value.fill(7);
  const source = { type: 'image/png', size: value.byteLength, arrayBuffer: async () => { throw Error('full source buffer forbidden'); }, slice: (start, end) => new Blob([value.slice(start, end)]) };
  const codec = create({ crypto: webcrypto, hashProvider: provider, hashMode: 'incremental' });
  const manifest = await codec.build({ photos: [{ id: 1, blob: source }], documents: [] });
  assert.equal(manifest.files[0].size, 1025);
});

test('missing provider and invalid provider fail closed', () => {
  assert.throws(() => create({ crypto: webcrypto, hashMode: 'incremental' }), /Provider/);
  assert.throws(() => create({ crypto: webcrypto, hashMode: 'incremental', hashProvider: { algorithm: 'SHA-256' } }), /Provider/);
});

test('incremental manifest aborts and propagates slice read errors', async () => {
  const codec = create({ crypto: webcrypto, hashProvider: provider, hashMode: 'incremental' });
  const controller = new AbortController(); controller.abort();
  await assert.rejects(codec.build(groups('synthetic'), { signal: controller.signal }), /Binärhash abgebrochen/);
  const failing = { type: 'image/png', size: 10, arrayBuffer: async () => { throw Error('full source buffer forbidden'); }, slice: () => ({ arrayBuffer: async () => { throw Error('synthetic slice read failure'); } }) };
  await assert.rejects(codec.build({ photos: [{ id: 1, blob: failing }], documents: [] }), /Binärlesung fehlgeschlagen/);
});
