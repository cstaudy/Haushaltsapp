import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSha256, sha256Base64, sha256File } from './documentHash.mjs';

test('document hash is calculated from the encoded file bytes', async () => {
  const base64 = Buffer.from('synthetic receipt bytes', 'utf8').toString('base64');
  const expected = '4113fa63b9f6a80f2f1b5f1d9458f3e1e04eede1888bbf8d126555fb4f542cab';
  assert.equal(sha256Base64(base64), expected);
  assert.equal(await sha256File({ readAsStringAsync: async () => base64 }, 'file:///synthetic.bin'), expected);
});

test('document hash rejects an empty or missing local source', async () => {
  assert.throws(() => sha256Base64(''), /Dateiinhalt/);
  await assert.rejects(() => sha256File(null, 'file:///synthetic.bin'), /Datei-Hash/);
});

test('document hash verification fails closed on malformed or changed content', () => {
  const expected = '4113fa63b9f6a80f2f1b5f1d9458f3e1e04eede1888bbf8d126555fb4f542cab';
  assert.equal(assertSha256(expected, expected), true);
  assert.throws(() => assertSha256(expected, '0'.repeat(64)), /Dateiintegrität/);
  assert.throws(() => assertSha256('not-a-hash', expected), /Dateiintegrität/);
});
