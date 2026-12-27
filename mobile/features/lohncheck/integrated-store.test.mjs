import test from 'node:test';
import assert from 'node:assert/strict';
import {openIntegratedLohnCheckStoreCore} from './integrated-store-core.mjs';
import {createLocalCloudSnapshotAdapter} from '../../src/cloudBackupLocalAdapter.mjs';

const fakeCrypto = {
  async random(length) { return new Uint8Array(length).fill(17); },
  async derive(password, salt) {
    const key = new Uint8Array(32);
    for (let index = 0; index < key.length; index++) key[index] = password[index % password.length] ^ salt[index % salt.length];
    return key;
  },
  async encrypt(key, clear) {
    const sealed = new Uint8Array(clear.length + 28);
    sealed.fill(91, 0, 12);
    for (let index = 0; index < clear.length; index++) sealed[index + 12] = clear[index] ^ key[index % key.length];
    sealed.fill(73, clear.length + 12);
    return sealed;
  },
  async decrypt(key, sealed) {
    const clear = new Uint8Array(sealed.length - 28);
    for (let index = 0; index < clear.length; index++) clear[index] = sealed[index + 12] ^ key[index % key.length];
    return clear;
  }
};

function makeDb() {
  const rows = new Map();
  return {
    rows,
    async execAsync() {},
    async getFirstAsync(_sql, ownerKey) { return rows.get(ownerKey) ?? null; },
    async runAsync(sql, ...args) {
      if (sql.startsWith('INSERT')) {
        const [ownerKey, saltHex, sealedHex] = args;
        if (rows.has(ownerKey)) return {changes: 0};
        rows.set(ownerKey, {revision: 0, salt_hex: saltHex, sealed_hex: sealedHex});
        return {changes: 1};
      }
      const [sealedHex, ownerKey, revision] = args;
      const row = rows.get(ownerKey);
      if (!row || row.revision !== revision) return {changes: 0};
      rows.set(ownerKey, {...row, sealed_hex: sealedHex, revision: revision + 1});
      return {changes: 1};
    }
  };
}

test('stores encrypted state per owner and reopens it after the session closes', async () => {
  const db = makeDb();
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const state = first.state;
  state.targets['2026-01'] = 160;
  await first.save(state, () => true);
  await first.close();

  const row = db.rows.get('user-a');
  assert.equal(row.revision, 1);
  assert.equal(row.sealed_hex.includes('2026-01'), false);
  assert.equal(row.sealed_hex.includes('correct horse battery'), false);
  const reopened = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  assert.equal(reopened.state.targets['2026-01'], 160);
  await reopened.close();
});

test('keeps owners separate and rejects a wrong passphrase', async () => {
  const db = makeDb();
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  await first.close();
  const second = await openIntegratedLohnCheckStoreCore(db, 'user-b', 'different passphrase', fakeCrypto);
  await second.close();
  assert.equal(db.rows.size, 2);
  await assert.rejects(
    openIntegratedLohnCheckStoreCore(db, 'user-a', 'wrong passphrase', fakeCrypto),
    /Passphrase falsch/
  );
});

test('rejects stale concurrent writes and closed sessions', async () => {
  const db = makeDb();
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const second = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const state = first.state;
  state.targets['2026-02'] = 120;
  await first.save(state, () => true);
  await assert.rejects(second.save(second.state, () => true), /Speicherkonflikt/);
  await first.close();
  await assert.rejects(first.save(state, () => true), /Tresor geschlossen/);
  await second.close();
});

test('excludes the private LohnCheck vault from household cloud snapshots', async () => {
  const db = {async execAsync() {}, async getAllAsync() { return []; }};
  const adapter = createLocalCloudSnapshotAdapter({db, householdId: 7, owner: 'user-a'});
  const snapshot = await adapter.create();
  assert.equal(Object.hasOwn(snapshot.settings.tables, 'lohncheck_private_vault'), false);
  assert.equal(Object.hasOwn(snapshot.settings.tables, 'lohncheck'), false);
});
