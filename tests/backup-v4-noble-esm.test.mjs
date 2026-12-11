import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { sha256 as vendoredSha256 } from '../public-demo/vendor/noble-hashes-2.4.0/sha2.js';
import { sha256 as lockedSha256 } from './backup-v4-hash-lab/node_modules/@noble/hashes/sha2.js';

const labRoot = new URL('./backup-v4-hash-lab/node_modules/@noble/hashes/', import.meta.url);
const vendorRoot = new URL('../public-demo/vendor/noble-hashes-2.4.0/', import.meta.url);
const integrity = JSON.parse(await readFile(new URL('../public-demo/vendor/noble-hashes-2.4.0/INTEGRITY.json', import.meta.url), 'utf8'));
const files = Object.keys(integrity.files);
const bytes = size => { const value = new Uint8Array(size); for (let i = 0; i < size; i += 1) value[i] = i % 251; return value; };
const hex = value => Buffer.from(value).toString('hex');
const normalizeTextBytes = value => Buffer.from(value.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
const subtleHash = async value => hex(await webcrypto.subtle.digest('SHA-256', value));
const incremental = async (hash, value, sliceSize) => { const state = hash.create(); for (let offset = 0; offset < value.length; offset += sliceSize) state.update(value.subarray(offset, Math.min(offset + sliceSize, value.length))); return hex(state.digest()); };

test('vendored files exactly match locked @noble/hashes 2.4.0 files and integrity records', async () => {
  assert.equal(integrity.package, '@noble/hashes');
  assert.equal(integrity.version, '2.4.0');
  assert.equal(integrity.license, 'MIT');
  for (const file of files) {
    const vendored = normalizeTextBytes(await readFile(new URL(file, vendorRoot)));
    const locked = normalizeTextBytes(await readFile(new URL(file, labRoot)));
    assert.deepEqual(vendored, locked, file);
    assert.equal(`sha256-${createHash('sha256').update(vendored).digest('hex')}`, integrity.files[file], file);
  }
});

test('vendored incremental SHA-256 matches locked package and WebCrypto', async () => {
  for (const size of [0, 1, 63, 64, 65537, 1048579]) {
    const value = bytes(size);
    for (const slice of [1, 17, 65536, 131072]) {
      const expected = await subtleHash(value);
      assert.equal(await incremental(vendoredSha256, value, slice), expected, `vendored size=${size} slice=${slice}`);
      assert.equal(await incremental(lockedSha256, value, slice), expected, `locked size=${size} slice=${slice}`);
    }
  }
});

test('vendored module has no runtime dependency on browser-external imports', async () => {
  const packageJson = JSON.parse(await readFile(new URL('./backup-v4-hash-lab/node_modules/@noble/hashes/package.json', import.meta.url), 'utf8'));
  assert.equal(packageJson.version, '2.4.0');
  assert.deepEqual(packageJson.dependencies ?? {}, {});
  assert.match((await readFile(new URL('../public-demo/vendor/noble-hashes-2.4.0/sha2.js', import.meta.url), 'utf8')), /from "\.\/(_md|_u64|utils)\.js"/);
  assert.match((await readFile(new URL('../public-demo/vendor/noble-hashes-2.4.0/_md.js', import.meta.url), 'utf8')), /from "\.\/(_u64|utils)\.js"/);
});
