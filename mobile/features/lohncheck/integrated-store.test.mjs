import test from 'node:test';
import assert from 'node:assert/strict';
import {openIntegratedLohnCheckStoreCore} from './integrated-store-core.mjs';
import {createLocalCloudSnapshotAdapter} from '../../src/cloudBackupLocalAdapter.mjs';
import {makeFullBackup,readBackupPackage} from './lib/backup.mjs';

let randomCounter = 0;
const fakeCrypto = {
  async random(length) { return new Uint8Array(length).fill(++randomCounter); },
  async digest(bytes) { const result = new Uint8Array(32); for (let i=0;i<bytes.length;i++) result[i%32]=(result[i%32]+bytes[i])&255; return result; },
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
    async getAllAsync(_sql, ownerKey) {
      return [...documents.values()].filter(row => row.owner_user_key === ownerKey);
    },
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

test('archives original documents only as owner-bound ciphertext and restores after reopening', async () => {
  const db = makeDb();
  const bytes = new TextEncoder().encode('Synthetische Abrechnung · Netto 1.234,56 EUR');
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const id = await first.archiveDocument({name: 'Abrechnung-Maerz.txt', mimeType: 'text/plain', bytes});
  assert.equal(await first.archiveDocument({name: 'Kopie.txt', mimeType: 'text/plain', bytes: bytes.slice()}), id);
  const csvBytes = new TextEncoder().encode('Buchungsdatum;Buchungstext;Betrag\n15.12.2026;Gehalt;1.234,56');
  const csvId = await first.archiveDocument({name: 'synthetic-bank.csv', mimeType: 'text/csv', bytes: csvBytes});
  const listed = await first.listDocuments();
  assert.equal(listed.length, 2, 'same source bytes must not create a duplicate');
  assert.ok(listed.some(item => item.name === 'Abrechnung-Maerz.txt' && item.size === bytes.length));
  assert.ok(listed.some(item => item.name === 'synthetic-bank.csv' && item.size === csvBytes.length));
  const raw = db.documents.get(`user-a:${id}`).sealed;
  assert.equal(new TextDecoder().decode(raw).includes('Abrechnung-Maerz.txt'), false);
  assert.equal(new TextDecoder().decode(raw).includes('Netto'), false);
  await first.close();
  const reopened = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const restored = await reopened.readDocument(id);
  assert.deepEqual(restored.bytes, bytes);
  assert.equal(restored.name, 'Abrechnung-Maerz.txt');
  const restoredCsv = await reopened.readDocument(csvId);
  assert.deepEqual(restoredCsv.bytes, csvBytes);
  assert.equal(restoredCsv.mimeType, 'text/csv');
  await reopened.close();
});

test('retries a colliding random document id without dropping the new document', async () => {
  const db = makeDb();
  const values = [1, 2, 2, 3];
  let call = 0;
  const collisionCrypto = { ...fakeCrypto, async random(length) { return new Uint8Array(length).fill(values[call++] ?? 4); } };
  const store = await openIntegratedLohnCheckStoreCore(db, 'user-collision', 'correct horse battery', collisionCrypto);
  const first = await store.archiveDocument({name:'first.txt',mimeType:'text/plain',bytes:new Uint8Array([1,2,3])});
  const second = await store.archiveDocument({name:'second.csv',mimeType:'text/csv',bytes:new Uint8Array([4,5,6])});
  assert.notEqual(first, second);
  assert.equal((await store.listDocuments()).length, 2);
  assert.equal(call, 4, 'the second document should retry once after the deliberate ID collision');
  await store.close();
});

test('fails closed with a stable archive error when an older encrypted original is corrupted', async () => {
  const db = makeDb();
  const store = await openIntegratedLohnCheckStoreCore(db, 'user-corrupt-doc-test', 'correct horse battery', fakeCrypto);
  const existingId = await store.archiveDocument({name:'first.txt',mimeType:'text/plain',bytes:new Uint8Array([1,2,3])});
  db.documents.get(`user-corrupt-doc-test:${existingId}`).sealed.fill(0);
  await assert.rejects(store.archiveDocument({name:'second.csv',mimeType:'text/csv',bytes:new Uint8Array([4,5,6])}), /Lohnzettelarchiv beschädigt/);
  await store.close();
});

test('copies SQLite BLOB views before asynchronous decryption can observe reused WASM memory', async () => {
  const backingDb = makeDb();
  const volatileDb = {
    ...backingDb,
    async getAllAsync(sql, ...args) {
      const rows = await backingDb.getAllAsync(sql, ...args);
      return rows.map(row => ({document_id:row.document_id}));
    },
    async getFirstAsync(sql, ...args) {
      const row = await backingDb.getFirstAsync(sql, ...args);
      if (!row?.sealed) return row;
      const wasmMemory = new Uint8Array(row.sealed);
      setTimeout(() => wasmMemory.fill(0), 0);
      return {...row, sealed: wasmMemory.subarray(0)};
    },
  };
  const delayedCrypto = {
    ...fakeCrypto,
    async decrypt(key, sealed) {
      await new Promise(resolve => setTimeout(resolve, 5));
      return fakeCrypto.decrypt(key, sealed);
    },
  };
  const store = await openIntegratedLohnCheckStoreCore(volatileDb, 'user-wasm-blob-test', 'correct horse battery', delayedCrypto);
  await store.archiveDocument({name:'first.txt',mimeType:'text/plain',bytes:new Uint8Array([1,2,3])});
  await store.archiveDocument({name:'second.csv',mimeType:'text/csv',bytes:new Uint8Array([4,5,6])});
  assert.equal((await store.listDocuments()).length, 2);
  await store.close();
});

test('full backup restores state and private originals into an empty owner vault', async () => {
  const sourceDb=makeDb(),targetDb=makeDb();
  const source=await openIntegratedLohnCheckStoreCore(sourceDb,'user-a','correct horse battery',fakeCrypto);
  const sourceState=source.state;sourceState.targets['2026-05']=144;await source.save(sourceState,()=>true);
  const original=new TextEncoder().encode('SYNTHETIC PAYSLIP 2026-05');
  await source.archiveDocument({name:'May.txt',mimeType:'text/plain',bytes:original});
  const documents=[];for(const item of await source.listDocuments())documents.push(await source.readDocument(item.id));
  const raw=await makeFullBackup(source.state,documents,'long synthetic backup passphrase',fakeCrypto);
  for(const document of documents)document.bytes.fill(0);
  await source.close();

  const target=await openIntegratedLohnCheckStoreCore(targetDb,'user-a','new local vault passphrase',fakeCrypto);
  const packageData=await readBackupPackage(raw,'long synthetic backup passphrase',fakeCrypto);
  for(const document of packageData.documents)await target.archiveDocument(document);
  await target.restore(packageData.state,()=>true);
  for(const document of packageData.documents)document.bytes.fill(0);
  assert.equal(target.state.targets['2026-05'],144);
  const restored=await target.readDocument((await target.listDocuments())[0].id);
  assert.deepEqual(restored.bytes,original);
  restored.bytes.fill(0);await target.close();
});

test('keeps private documents separated by owner and refuses access after vault lock', async () => {
  const db = makeDb();
  const first = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  const id = await first.archiveDocument({name: 'Lohn.pdf', mimeType: 'application/pdf', bytes: new Uint8Array([37, 80, 68, 70])});
  const second = await openIntegratedLohnCheckStoreCore(db, 'user-b', 'different passphrase', fakeCrypto);
  assert.deepEqual(await second.listDocuments(), []);
  await assert.rejects(second.readDocument(id), /Dokument nicht gefunden/);
  await first.close();
  await assert.rejects(first.listDocuments(), /Tresor geschlossen/);
  await second.close();
});

test('rejects invalid and oversized private documents before database writes', async () => {
  const db = makeDb();
  const store = await openIntegratedLohnCheckStoreCore(db, 'user-a', 'correct horse battery', fakeCrypto);
  await assert.rejects(store.archiveDocument({name: '../pay.txt', mimeType: 'text/plain', bytes: new Uint8Array([1])}), /Dateiname ungültig/);
  await assert.rejects(store.archiveDocument({name: 'large.pdf', mimeType: 'application/pdf', bytes: new Uint8Array(8_000_001)}), /größer als 8 MB/);
  assert.equal(db.documents.size, 0);
  await store.close();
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
