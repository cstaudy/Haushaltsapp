import test from 'node:test';
import assert from 'node:assert/strict';
import { createSecureCloudFileSystem } from './cloudBackupFileSystem.mjs';

test('secure Expo bridge accepts only generated household files and rejects traversal', async () => {
  const calls = [];
  const base = {
    documentDirectory: 'file:///private/app/',
    async getInfoAsync(uri) { calls.push(['info', uri]); return { exists: true, isDirectory: false, size: 3, uri }; },
    async readAsStringAsync(uri) { calls.push(['read', uri]); return 'AQID'; },
    async makeDirectoryAsync(uri) { calls.push(['mkdir', uri]); },
    async writeAsStringAsync(uri) { calls.push(['write', uri]); },
  };
  const fs = createSecureCloudFileSystem({ fileSystem: base, householdId: 7 });
  assert.equal(fs.securityAttestation, 'expo-private-canonical-root-v1');
  assert.equal((await fs.getInfoAsync('file:///private/app/receipts/7_1700000000000_abcdef.pdf')).size, 3);
  await assert.rejects(() => fs.getInfoAsync('file:///private/app/receipts/7_1700000000000_abcdef.pdf/../other'), /Unsicher|auÃŸerhalb/);
  await assert.rejects(() => fs.readAsStringAsync('file:///private/app/receipts/8_1700000000000_abcdef.pdf', { encoding: 'base64' }), /Unsicher/);
  await assert.rejects(() => fs.makeDirectoryAsync('file:///private/app/other/', { intermediates: true }), /private Belegverzeichnis/);
  assert.equal(calls.length, 1);
});

test('secure Expo bridge fails closed for symlink targets and never writes them', async () => {
  let writes = 0;
  const base = {
    documentDirectory: 'file:///private/app/',
    async getInfoAsync() { return { exists: true, isDirectory: false, isSymlink: true, size: 3 }; },
    async readAsStringAsync() { throw new Error('read must not be reached'); },
    async makeDirectoryAsync() {},
    async writeAsStringAsync() { writes += 1; },
  };
  const fs = createSecureCloudFileSystem({ fileSystem: base, householdId: 7 });
  const uri = 'file:///private/app/receipts/7_1700000000000_abcdef.pdf';
  await assert.rejects(() => fs.readAsStringAsync(uri, { encoding: 'base64' }), /Symlink/);
  await assert.rejects(() => fs.writeAsStringAsync(uri, 'AQID', { encoding: 'base64' }), /Symlink/);
  assert.equal(writes, 0);
});
