import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { sha256 } from '@noble/hashes/sha2.js';
import photoModule from '../../public-demo/backup-v4-photo-adapter.js';

const { streamBlob } = photoModule;
const digestHex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
async function hashChunks(iterable, signal) {
  const hash = sha256.create();
  for await (const chunk of iterable) {
    if (signal?.aborted) throw Error('Hashlesung abgebrochen');
    if (!(chunk instanceof Uint8Array) || chunk.length === 0) throw Error('Ungültiger Hash-Chunk');
    hash.update(chunk);
  }
  if (signal?.aborted) throw Error('Hashlesung abgebrochen');
  return digestHex(hash.digest());
}
async function subtleHex(blob) { return digestHex(await webcrypto.subtle.digest('SHA-256', await blob.arrayBuffer())); }
function blobOf(size) { const bytes = new Uint8Array(size); for (let i = 0; i < size; i++) bytes[i] = i % 251; return new Blob([bytes], { type: 'application/octet-stream' }); }

test('empty input matches WebCrypto and zero-byte browser files remain rejected', async () => {
  const expected = digestHex(await webcrypto.subtle.digest('SHA-256', new Uint8Array()));
  assert.equal(await hashChunks([]), expected);
  await assert.rejects(async () => { for await (const _ of streamBlob(new Blob([]))) {} }, /Streaming-Blob/);
});

test('small files and slice boundaries match subtle.digest byte-for-byte', async () => {
  for (const size of [1, 2, 63, 64, 65, 1024, 65535, 65536, 65537]) {
    const blob = blobOf(size);
    assert.equal(await hashChunks(streamBlob(blob, { chunkSize: 64 * 1024 })), await subtleHex(blob), `size ${size}`);
    assert.equal(await hashChunks(streamBlob(blob, { chunkSize: 17 })), await subtleHex(blob), `slice size ${size}`);
  }
});

test('large synthetic blob is hashed incrementally without full source arrayBuffer', async () => {
  const source = blobOf(16 * 1024 * 1024 + 31);
  const expected = await subtleHex(source);
  source.arrayBuffer = () => { throw Error('full source buffer must not be requested'); };
  assert.equal(await hashChunks(streamBlob(source, { chunkSize: 64 * 1024 })), expected);
});

test('changed bytes, read errors and aborts fail closed', async () => {
  const source = blobOf(4097), expected = await subtleHex(source);
  const changed = (async function* () { yield new Uint8Array([1, 2, 3]); })();
  assert.notEqual(await hashChunks(changed), expected);
  const failing = (async function* () { yield new Uint8Array([1]); throw Error('synthetic read error'); })();
  await assert.rejects(hashChunks(failing), /synthetic read error/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(hashChunks((async function* () { yield new Uint8Array([1]); })(), controller.signal), /abgebrochen/);
});

test('invalid chunks are rejected', async () => {
  await assert.rejects(hashChunks([new Uint8Array([])]), /Ungültiger Hash-Chunk/);
  await assert.rejects(hashChunks([new Uint8Array([1]), new Uint8Array([2])], (() => { const c = new AbortController(); c.abort(); return c.signal; })()), /abgebrochen/);
});

