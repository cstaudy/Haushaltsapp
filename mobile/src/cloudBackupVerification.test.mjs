import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthenticatedCloudBackupController } from './cloudBackupController.mjs';
import { createCloudSnapshot } from './cloudBackupSnapshot.mjs';

test('key verification fails closed without backup or configured local key', async () => {
  const values = new Map();
  const controller = createAuthenticatedCloudBackupController({
    transport: { async list() { return []; }, async upload() {}, async download() {} },
    owner: 'synthetic-user',
    snapshotProvider: { async create() { return createCloudSnapshot({}); } },
    restoreProvider: { async preview() { return { counts: {} }; }, async apply() { return {}; } },
    recoveryStore: { async get(key) { return values.get(key); }, async set(key, value) { values.set(key, value); } },
  });
  assert.equal(await controller.verifyRecoveryKey({ recoveryKey: 'A'.repeat(43) }), false);
  const configured = (await controller.setupRecoveryKey()).recoveryKey;
  assert.equal(await controller.verifyRecoveryKey({ recoveryKey: configured }), true);
});

test('a fresh controller instance can verify and restore from persisted encrypted bytes', async () => {
  let stored;
  const transport = {
    async upload({ ciphertext, ciphertextSha256 }) { stored = { id: 'device-switch-1', state: 'complete', bytes: ciphertext.length, ciphertextSha256, ciphertext }; return stored; },
    async list() { return stored ? [{ ...stored, ciphertext: undefined }] : []; },
    async download() { return stored.ciphertext; },
  };
  const store = new Map();
  const makeController = (recoveryStore, restoreProvider) => createAuthenticatedCloudBackupController({
    transport,
    owner: 'synthetic-device-switch',
    snapshotProvider: { async create() { return createCloudSnapshot({ households: [{ id: 7 }], finance: [{ id: 1 }], bookings: [{ id: 1 }], settings: { detail: 'standard' } }); } },
    restoreProvider,
    recoveryStore,
  });
  const persistentStore = { async get(key) { return store.get(key); }, async set(key, value) { store.set(key, value); } };
  const first = makeController(persistentStore, { async preview() { return { counts: {} }; }, async apply() { return {}; } });
  const key = (await first.setupRecoveryKey()).recoveryKey;
  await first.createNow();
  const freshValues = new Map();
  let applied = false;
  const second = makeController({ async get(name) { return freshValues.get(name); }, async set(name, value) { freshValues.set(name, value); } }, { async preview(snapshot) { return { counts: { households: snapshot.households.length, bookings: snapshot.bookings.length } }; }, async apply(_snapshot, options) { applied = options.explicitConfirmation === true; return { restored: true }; } });
  assert.equal(await second.verifyRecoveryKey({ recoveryKey: key }), true);
  const preview = await second.prepareRestore({});
  assert.deepEqual(preview.counts, { households: 1, bookings: 1 });
  await second.confirmRestore({ token: preview.token, confirm: true });
  assert.equal(applied, true);
});
