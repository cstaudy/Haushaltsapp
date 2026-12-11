import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthenticatedCloudBackupController } from './cloudBackupController.mjs';
import { createCloudSnapshot } from './cloudBackupSnapshot.mjs';
import { decryptCloudSnapshot } from './cloudBackupCrypto.mjs';

function sample() { return createCloudSnapshot({ finance: [{ id: 'entry-1' }], accounts: [{ id: 'account-1' }], bookings: [{ id: 'entry-1' }], categories: [{ id: 'category-1' }], savingsGoals: [{ id: 'goal-1' }], budgets: [{ id: 'budget-1' }], recurringBookings: [{ id: 'recurring-1' }], households: [{ id: 'household-1' }], receipts: [{ id: 'receipt-1' }], documents: [{ id: 'document-1' }], outbox: [{ id: 'outbox-1' }], conflicts: [], settings: { detail: 'standard' } }); }

function fixture({ snapshot = sample() } = {}) {
  const values = new Map(); let item = null; let id = 'backup-1';
  const transport = {
    async upload({ ciphertext, ciphertextSha256, onProgress }) { item = { id, state: 'complete', bytes: ciphertext.length, expectedBytes: ciphertext.length, ciphertextSha256, expectedParts: 1, ciphertext }; onProgress?.({ uploadedBytes: ciphertext.length, totalBytes: ciphertext.length }); return { id, state: 'complete', bytes: ciphertext.length, ciphertextSha256 }; },
    async list() { return item ? [{ ...item, ciphertext: undefined }] : []; },
    async download() { return item.ciphertext; },
    async usage() { return { bytes: item?.bytes || 0, objects: item ? 1 : 0 }; },
  };
  let restoredSnapshot = null;
  const restore = { async preview(value) { return { counts: Object.fromEntries(Object.entries(value).filter(([, item]) => Array.isArray(item)).map(([key, item]) => [key, item.length])) }; }, async apply(value, options) { assert.equal(options.explicitConfirmation, true); restoredSnapshot = value; return { restoredFields: Object.keys(value).length }; } };
  const controller = createAuthenticatedCloudBackupController({ transport, owner: 'synthetic_A', snapshotProvider: { async create() { return snapshot; } }, restoreProvider: restore, recoveryStore: { async get(key) { return values.get(key); }, async set(key, value) { values.set(key, value); } }, metadataStore: { async get(key) { return values.get(key); }, async set(key, value) { values.set(key, value); } }, clock: () => Date.parse('2026-11-26T12:00:00.000Z') });
  return { controller, transport, restore, get restoredSnapshot() { return restoredSnapshot; } };
}

test('authenticated controller encrypts before upload and reports progress', async () => {
  const { controller } = fixture(); const key = (await controller.setupRecoveryKey()).recoveryKey; const progress = [];
  const result = await controller.createNow({ onProgress: value => progress.push(value) });
  assert.equal(result.state, 'complete'); assert.equal(progress.length, 1); assert.equal(await controller.verifyRecoveryKey({ recoveryKey: key }), true);
  assert.equal((await controller.storageUsage()).objects, 1); assert.equal((await controller.lastSuccessful()).completedAt, '2026-11-26T12:00:00.000Z');
});
test('controller requires explicit restore confirmation and re-downloads after preview', async () => {
  const { controller } = fixture(); await controller.setupRecoveryKey(); await controller.createNow();
  const preview = await controller.prepareRestore({}); assert.match(preview.token, /^restore-[0-9a-f]{32}$/); await assert.rejects(() => controller.confirmRestore({ token: preview.token }), /ausdrückliche Wiederherstellungsbestätigung/i);
  const restored = await controller.confirmRestore({ token: preview.token, confirm: true }); assert.equal(restored.restored, true); await assert.rejects(() => controller.confirmRestore({ token: preview.token, confirm: true }), /Wiederherstellungsvorschau abgelaufen/);
});
test('controller rejects tampered encrypted bytes and foreign owner identifiers', async () => {
  const { controller, transport } = fixture(); await controller.setupRecoveryKey(); await controller.createNow(); const original = transport.download; transport.download = async args => { const bytes = await original(args); const copy = new Uint8Array(bytes); copy[copy.length - 1] ^= 1; return copy; };
  await assert.rejects(() => controller.prepareRestore({}), /Integrität|entschlüsselt/i); assert.throws(() => createAuthenticatedCloudBackupController({ transport, owner: 'synthetic A', snapshotProvider: { create: async () => sample() }, restoreProvider: { preview: async () => ({}), apply: async () => ({}) } }), /Identität/);
});
// EOF
test('recovery key decrypts only the intended snapshot', async () => {
  const { controller, transport } = fixture(); const key = (await controller.setupRecoveryKey()).recoveryKey; await controller.createNow(); const encrypted = await transport.download({ id: 'backup-1' }); const snapshot = await decryptCloudSnapshot(encrypted, key); assert.equal(snapshot.households[0].id, 'household-1'); await assert.rejects(() => decryptCloudSnapshot(encrypted, 'A'.repeat(43)), /nicht entschlüsselt|ungültig/i);
});
test('encrypted cloud backup round-trips offline creates and conflict markers under the same account', async () => {
  const id = '00000000-0000-4000-8000-000000000060';
  const pendingSync = { version: 1, owner: 'synthetic_A', entries: [{ id, kind: 'personal', householdId: null, createdAt: '2026-12-11T09:00:00.000Z', payload: { request_id: id, amount_cents: -1234, booked_on: '2026-12-11', merchant: 'Synthetischer Markt', category: 'Lebensmittel' } }], conflicts: [{ request_id: id, kind: 'personal' }] };
  const harness = fixture({ snapshot: createCloudSnapshot({ pendingSync }) });
  const { controller, transport } = harness;
  const key = (await controller.setupRecoveryKey()).recoveryKey;
  await controller.createNow();
  const encrypted = await transport.download({ id: 'backup-1' });
  assert.notEqual(new TextDecoder().decode(encrypted).includes('Synthetischer Markt'), true);
  const decrypted = await decryptCloudSnapshot(encrypted, key);
  assert.deepEqual(decrypted.pendingSync, pendingSync);
  const preview = await controller.prepareRestore({});
  await controller.confirmRestore({ token: preview.token, confirm: true });
  assert.deepEqual(harness.restoredSnapshot.pendingSync, pendingSync);
});
