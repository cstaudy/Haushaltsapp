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
  async digest(bytes) { const result = new Uint8Array(32); for (let i=0;i<bytes.length;i++) result[i%32]=(result[i%32]+bytes[i])&255; return result; },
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
  const documents = new Map();
  return {
    rows,
    documents,
    async execAsync() {},
    async getFirstAsync(sql, ...args) {
      if (sql.includes('lohncheck_private_documents')) {
        const [ownerKey, documentId] = args;
        return documents.get(`${ownerKey}:${documentId}`) ?? null;
      }
      return rows.get(args[0]) ?? null;
    },
    async getAllAsync(_sql, ownerKey) { return [...documents.values()].filter(row => row.owner_user_key === ownerKey); },
    async runAsync(sql, ...args) {
      if (sql.startsWith('INSERT INTO lohncheck_private_documents')) {
        const [ownerKey, documentId, sealed] = args;
        if (documents.has(`${ownerKey}:${documentId}`)) return {changes: 0};
        documents.set(`${ownerKey}:${documentId}`, {owner_user_key: ownerKey, document_id: documentId, sealed: new Uint8Array(sealed)});
        return {changes: 1};
      }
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

test('archives original documents as owner-bound ciphertext and restores after reopening', async () => {
  const db = makeDb();
  const bytes = new TextEncoder().encode('Synthetic payroll · net 1234.56 EUR');
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const id = await first.archiveDocument({name:'Payslip.txt',mimeType:'text/plain',bytes});
  assert.equal(await first.archiveDocument({name:'copy.txt',mimeType:'text/plain',bytes:bytes.slice()}), id);
  assert.equal((await first.listDocuments()).length, 1);
  const sealed = db.documents.get(`user-a:${id}`).sealed;
  assert.equal(new TextDecoder().decode(sealed).includes('Payslip.txt'), false);
  assert.equal(new TextDecoder().decode(sealed).includes('1234.56'), false);
  await first.close();
  const reopened = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  assert.deepEqual((await reopened.readDocument(id)).bytes, bytes);
  await reopened.close();
});

test('keeps private document archive separated by owner and vault lock', async () => {
  const db = makeDb();
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const id = await first.archiveDocument({name:'Payslip.pdf',mimeType:'application/pdf',bytes:new Uint8Array([37,80,68,70])});
  const second = await openIntegratedLohnCheckStoreCore(db, 'user-b', 'different passphrase', fakeCrypto);
  assert.deepEqual(await second.listDocuments(), []);
  await first.close();
  await assert.rejects(first.listDocuments(), /Tresor geschlossen/);
  await second.close();
  assert.equal(typeof id, 'string');
});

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
  assert.equal(Object.hasOwn(snapshot.settings.tables, 'lohncheck_private_documents'), false);
  assert.equal(Object.hasOwn(snapshot.settings.tables, 'lohncheck'), false);
});
