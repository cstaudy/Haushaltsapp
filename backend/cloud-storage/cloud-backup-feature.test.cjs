'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSnapshot } = require('./cloud-backup-contract.cjs');
const { createCloudBackupFeature } = require('./cloud-backup-feature.cjs');

function providers() {
  const records = [];
  const metadata = new Map();
  const snapshot = createSnapshot({
    finance: [{ id: 'f1', amount: '12.34' }],
    accounts: [{ id: 'a1' }],
    bookings: [{ id: 'b1' }],
    categories: [{ id: 'c1' }],
    savingsGoals: [{ id: 'g1' }],
    budgets: [{ id: 'budget-1' }],
    recurringBookings: [{ id: 'recurring-1' }],
    households: [{ id: 'h1' }],
    receipts: [{ id: 'r1' }],
    documents: [{ id: 'd1' }],
    settings: { currency: 'EUR' }
  });
  const transport = {
    async upload({ owner, ciphertext, ciphertextSha256, onProgress }) {
      records.push({ id: 'backup-1', owner, ciphertext: Buffer.from(ciphertext), ciphertextSha256 });
      if (onProgress) onProgress({ uploadedBytes: ciphertext.length, totalBytes: ciphertext.length });
      return { id: 'backup-1', state: 'complete', bytes: ciphertext.length, ciphertextSha256 };
    },
    async list({ owner }) {
      return records.map(item => ({ id: item.id, owner: item.owner, state: 'complete', bytes: item.ciphertext.length, ciphertextSha256: item.ciphertextSha256 }));
    },
    async download({ id }) {
      const item = records.find(candidate => candidate.id === id);
      return Buffer.from(item.ciphertext);
    },
    async usage() { return { bytes: records.reduce((sum, item) => sum + item.ciphertext.length, 0), objects: records.length }; }
  };
  const feature = createCloudBackupFeature({
    env: { NODE_ENV: 'test', CLOUD_STORAGE_EXPERIMENTAL: '1', CLOUD_BACKUP_FEATURE_ENABLED: '1' },
    snapshotProvider: { async create() { return snapshot; } },
    cryptoProvider: {
      async encrypt(value) { return Buffer.from(JSON.stringify(value), 'utf8'); },
      async decrypt(value) { return JSON.parse(Buffer.from(value).toString('utf8')); }
    },
    transport,
    metadataStore: { async get(key) { return metadata.get(key); }, async set(key, value) { metadata.set(key, value); } },
    clock: () => Date.parse('2026-01-01T00:00:00.000Z')
  });
  return { feature, transport, records, snapshot };
}

test('cloud backup is disabled by default and in production', async () => {
  assert.equal(createCloudBackupFeature({
    env: { NODE_ENV: 'test', CLOUD_STORAGE_EXPERIMENTAL: '1' },
    snapshotProvider: { async create() {} },
    cryptoProvider: { async encrypt() {}, async decrypt() {} },
    transport: { async upload() {}, async list() { return []; }, async download() {} }
  }).enabled(), false);
  assert.equal(createCloudBackupFeature({
    env: { NODE_ENV: 'production', CLOUD_STORAGE_EXPERIMENTAL: '1', CLOUD_BACKUP_FEATURE_ENABLED: '1' },
    snapshotProvider: { async create() {} },
    cryptoProvider: { async encrypt() {}, async decrypt() {} },
    transport: { async upload() {}, async list() { return []; }, async download() {} }
  }).enabled(), false);
});

test('createNow uploads, reports progress, and records only complete backups', async () => {
  const { feature } = providers();
  const progress = [];
  const result = await feature.createNow({ actor: 'synthetic_A' }, { onProgress: value => progress.push(value) });
  assert.equal(result.state, 'complete');
  assert.equal(result.owner, 'synthetic_A');
  assert.equal(progress.length, 1);
  assert.equal((await feature.lastSuccessful({ actor: 'synthetic_A' })).id, 'backup-1');
});

test('lists interrupted backups and reports storage usage', async () => {
  const { feature, transport } = providers();
  transport.list = async () => [
    { id: 'pending-1', owner: 'synthetic_A', state: 'pending' },
    { id: 'foreign', owner: 'synthetic_B', state: 'interrupted' }
  ];
  assert.deepEqual((await feature.interrupted({ actor: 'synthetic_A' })).map(item => item.id), ['pending-1']);
  assert.deepEqual(await feature.storageUsage({ actor: 'synthetic_A' }), { bytes: 0, objects: 0 });
});

test('automatic backup honors disabled, Wi-Fi, and interval gates', async () => {
  let now = Date.parse('2026-01-01T00:00:00.000Z');
  const { feature } = providers();
  feature.configureSchedule({ actor: 'synthetic_A' }, { enabled: true, intervalMinutes: 60, wifiOnly: true });
  assert.deepEqual(await feature.runAutomatic({ actor: 'synthetic_A' }, { networkType: 'cellular' }), { status: 'skipped', reason: 'wifi-required' });
  assert.equal((await feature.runAutomatic({ actor: 'synthetic_A' }, { networkType: 'wifi' })).status, 'started');
  now += 30 * 60 * 1000;
  assert.equal((await feature.runAutomatic({ actor: 'synthetic_A' }, { networkType: 'wifi' })).reason, 'interval-not-due');
});

test('restore requires preview, explicit confirmation, and a fresh download', async () => {
  const { feature, transport } = providers();
  await feature.createNow({ actor: 'synthetic_A' });
  const preview = await feature.prepareRestore({ actor: 'synthetic_A' }, 'backup-1');
  assert.equal(preview.counts.finance, 1);
  await assert.rejects(() => feature.confirmRestore({ actor: 'synthetic_A' }, { token: preview.token, confirm: false, restore: { apply() {} } }), /bestätigung/i);
  let applied;
  const restore = { apply(snapshot) { applied = snapshot; return { imported: true }; } };
  assert.deepEqual((await feature.confirmRestore({ actor: 'synthetic_A' }, { token: preview.token, confirm: true, restore })).result, { imported: true });
  assert.equal(applied.settings.currency, 'EUR');
  await assert.rejects(() => feature.confirmRestore({ actor: 'synthetic_A' }, { token: preview.token, confirm: true, restore }), /abgelaufen/);
});

test('restore rejects a tampered object and a foreign actor', async () => {
  const { feature, records } = providers();
  await feature.createNow({ actor: 'synthetic_A' });
  const preview = await feature.prepareRestore({ actor: 'synthetic_A' }, 'backup-1');
  records[0].ciphertext[0] ^= 1;
  await assert.rejects(() => feature.confirmRestore({ actor: 'synthetic_A' }, { token: preview.token, confirm: true, restore: { apply() {} } }), /integrität/i);
  const second = await feature.prepareRestore({ actor: 'synthetic_A' }, 'backup-1').catch(() => null);
  assert.equal(second, null);
  const fresh = providers();
  await fresh.feature.createNow({ actor: 'synthetic_A' });
  const foreignPreview = await fresh.feature.prepareRestore({ actor: 'synthetic_A' }, 'backup-1');
  await assert.rejects(() => fresh.feature.confirmRestore({ actor: 'synthetic_B' }, { token: foreignPreview.token, confirm: true, restore: { apply() {} } }), /abgelaufen/i);
});

test('recovery setup and verification are explicit injected operations', async () => {
  const calls = [];
  const { feature } = providers();
  const configured = createCloudBackupFeature({
    env: { NODE_ENV: 'test', CLOUD_STORAGE_EXPERIMENTAL: '1', CLOUD_BACKUP_FEATURE_ENABLED: '1' },
    snapshotProvider: { async create() { return createSnapshot(); } },
    cryptoProvider: { async encrypt(value) { return Buffer.from(JSON.stringify(value)); }, async decrypt(value) { return JSON.parse(Buffer.from(value).toString()); } },
    transport: { async upload() { return { id: 'x', state: 'complete', bytes: 1, ciphertextSha256: '0'.repeat(64) }; }, async list() { return []; }, async download() {} },
    recoveryProvider: { async setup(value) { calls.push(['setup', value.owner]); return { configured: true }; }, async verify(value) { calls.push(['verify', value.owner]); return true; } }
  });
  assert.deepEqual(await configured.setupRecoveryKey({ actor: 'synthetic_A' }), { configured: true });
  assert.equal(await configured.verifyRecoveryKey({ actor: 'synthetic_A' }), true);
  assert.deepEqual(calls, [['setup', 'synthetic_A'], ['verify', 'synthetic_A']]);
  await assert.rejects(() => feature.setupRecoveryKey({ actor: 'synthetic_A' }), /nicht verbunden/);
});

test('snapshot contract requires all collections and object settings', () => {
  const valid = createSnapshot();
  assert.equal(valid.settings.constructor, Object);
  assert.throws(() => createSnapshot({ settings: [] }), /Einstellungen/);
  assert.throws(() => createSnapshot({ bookings: null }), /Cloud-Backupfeld bookings/);
});
