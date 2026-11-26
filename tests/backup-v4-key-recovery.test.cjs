'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const recovery = require('../public-demo/backup-v4-key-recovery.js');

test('device-independent recovery envelope round-trips a key', async () => {
  const key = Uint8Array.from({ length: 32 }, (_, index) => index);
  const envelope = await recovery.createRecoveryEnvelope(key, 'correct horse battery staple');
  assert.equal(envelope.version, 1);
  assert.equal(envelope.cipher, 'AES-256-GCM');
  assert.deepEqual(Array.from(await recovery.unlockRecoveryEnvelope(envelope, 'correct horse battery staple')), Array.from(key));
});

test('recovery envelope rejects a wrong passphrase and short passphrases', async () => {
  const envelope = await recovery.createRecoveryEnvelope(new Uint8Array(32), 'correct horse battery staple');
  await assert.rejects(() => recovery.unlockRecoveryEnvelope(envelope, 'wrong passphrase'), /ungültig/i);
  await assert.rejects(() => recovery.createRecoveryEnvelope(new Uint8Array(32), 'too-short'), /mindestens 12/i);
});

test('recovery envelope is portable JSON and does not contain the raw key', async () => {
  const key = Uint8Array.from({ length: 32 }, () => 7);
  const envelope = await recovery.createRecoveryEnvelope(key, 'another sufficiently long passphrase');
  const serialized = JSON.stringify(envelope);
  assert.equal(serialized.includes('777777'), false);
  assert.deepEqual(Object.keys(JSON.parse(serialized)).sort(), ['cipher', 'ciphertext', 'iterations', 'kdf', 'nonce', 'salt', 'version']);
});
