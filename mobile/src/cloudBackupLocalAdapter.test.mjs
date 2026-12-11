import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalCloudRestoreAdapter, createLocalCloudSnapshotAdapter } from './cloudBackupLocalAdapter.mjs';
import { createSecureCloudFileSystem } from './cloudBackupFileSystem.mjs';
import { sha256 } from '@noble/hashes/sha2.js';

const toBase64 = bytes => Buffer.from(bytes).toString('base64');
const hex = bytes => Array.from(sha256(bytes), byte => byte.toString(16).padStart(2, '0')).join('');

function sourceDb(document) {
  const tables = {
    recurring_incomes: [{ id: 78, household_id: 7, name: 'Synthetischer Lohn', amount_cents: 250000, day_of_month: 1, interval_months: 1, annual_extra_cents: 0, first_due_on: '2026-11-01', finance_scope: 'private', owner_user_key: 'user-a' }],
    households: [{ id: 7, name: 'Synthetischer Haushalt' }], categories: [{ id: 1, name: 'Test', parent_id: null, sort_order: 7, archived_at: '2026-10-01' }], merchants: [{ id: 9, name: 'Testmarkt', country: 'AT' }], merchant_category_preferences: [{ household_id: 7, merchant_id: 9, category_id: 1, finance_scope: 'private', owner_user_key: 'user-a', last_confirmed_at: '2026-10-01' }],
    entries: [{ id: 11, household_id: 7, kind: 'expense', merchant_id: null, amount_cents: 1234, booked_on: '2026-11-26', description: 'Synthetischer Beleg', finance_scope: 'private', owner_user_key: 'user-a' }],
    allocations: [], budgets: [{ id: 22, household_id: 7, category_id: 1, period: 'month', amount_cents: 5000, finance_scope: 'private', owner_user_key: 'user-a' }], financial_accounts: [{ id: 88, household_id: 7, name: 'Synthetik-Konto', balance_cents: 12345, as_of: '2026-11-26', bank_name: 'Synthetikbank', finance_scope: 'private', owner_user_key: 'user-a' }], recurring_costs: [{ id: 77, household_id: 7, name: 'Synthetisches Abo', amount_cents: 1299, day_of_month: 5, category_id: null, interval_months: 1, annual_extra_cents: 0, first_due_on: '2026-11-05', finance_scope: 'private', owner_user_key: 'user-a' }], loans: [{ id: 99, household_id: 7, name: 'Synthetischer Kredit', remaining_cents: 50000, monthly_payment_cents: 2500, day_of_month: 15, as_of: '2026-11-26', first_due_on: '2026-12-15', term_months: 24, annual_interest_percent: 3.5, start_date: '2026-01-15', finance_scope: 'private', owner_user_key: 'user-a' }], pets: [{ id: 66, household_id: 7, name: 'Synthetik-Hund', monthly_cents: 5000, quarterly_cents: 3000, yearly_cents: 12000, annual_extra_cents: 6000, created_on: '2026-11-26', finance_scope: 'private', owner_user_key: 'local-device' }], settings: [{ household_id: 7, detail: 'standard' }],
    household_modules: [], joint_plan: [], joint_plan_budgets: [], savings_goals: [{ id: 111, household_id: 7, name: 'Synthetische Rücklage', target_cents: 100000, opening_cents: 10000, monthly_plan_cents: 5000, target_date: '2027-12-31', created_on: '2026-11-26', finance_scope: 'private', owner_user_key: 'user-a' }], savings_deposits: [], shopping_items: [{ id: 33, household_id: 7, name: 'Synthetische Milch', quantity: '2', estimated_cents: 399, purchased: 0, created_on: '2026-11-26' }], vehicle_plans: [{ id: 44, household_id: 7, name: 'Synthetik-Auto', vehicle_type: 'car', monthly_fuel_cents: 10000, annual_insurance_cents: 60000, annual_tax_cents: 12000, annual_maintenance_cents: 50000, created_on: '2026-11-26', finance_scope: 'private', owner_user_key: 'local-device' }], family_plans: [{ id: 55, household_id: 7, name: 'Synthetisches Kind', member_type: 'child', monthly_food_cents: 15000, monthly_care_cents: 5000, annual_education_cents: 24000, annual_health_cents: 12000, annual_activities_cents: 18000, created_on: '2026-11-26', finance_scope: 'private', owner_user_key: 'local-device' }], future_scenarios: [{ id: 56, household_id: 7, name: 'Synthetisches Szenario', monthly_income_cents: 250000, monthly_expense_cents: 180000, monthly_reserve_cents: 20000, months: 12, annual_growth_bps: 0, created_on: '2026-11-26', finance_scope: 'private', owner_user_key: 'user-a' }], local_documents: document ? [document] : [],
    booking_operation_keys: [], account_booking_links: [], account_transfers: [], account_balance_adjustments: [],
  };
  return {
    tables,
    async execAsync() {},
    async getAllAsync(sql) {
      if (sql.startsWith('PRAGMA')) return [{ name: 'term_months' }, { name: 'annual_interest_percent' }, { name: 'start_date' }];
      const name = Object.keys(tables).find(key => sql.includes(`FROM ${key}`));
      return tables[name] || [];
    },
  };
}

function restoreDb() {
  const inserted = [];
  const db = {
    inserted,
    async execAsync() {},
    async getAllAsync(sql) { return sql.startsWith('PRAGMA') ? [{ name: 'term_months' }, { name: 'annual_interest_percent' }, { name: 'start_date' }] : []; },
    async getFirstAsync() { return null; },
    async runAsync(sql, ...args) { inserted.push({ sql, args }); },
    async withExclusiveTransactionAsync(callback) { await callback({ async runAsync(sql, ...args) { inserted.push({ sql, args }); } }); },
  };
  return db;
}

function fileSystemFor(bytes) {
  const root = 'file:///private/app/receipts/';
  const path = `${root}7_1700000000000_abcdef.pdf`;
  const files = new Map([[path, toBase64(bytes)]]);
  const base = {
    documentDirectory: 'file:///private/app/',
    async getInfoAsync(uri) { const encoded = files.get(uri); return encoded ? { exists: true, isDirectory: false, size: Buffer.from(encoded, 'base64').length, uri } : { exists: false, isDirectory: false, uri }; },
    async readAsStringAsync(uri) { return files.get(uri); },
    async makeDirectoryAsync() {},
    async writeAsStringAsync(uri, encoded) { files.set(uri, encoded); },
  };
  return { fs: createSecureCloudFileSystem({ fileSystem: base, householdId: 7 }), files, path };
}

test('snapshot and restore preserve document bytes, size and SHA-256 metadata', async () => {
  const bytes = Uint8Array.from([0, 1, 2, 3, 254, 255]);
  const { fs, files, path } = fileSystemFor(bytes);
  const document = { id: 91, household_id: 7, name: 'synthetic.pdf', mime_type: 'application/pdf', document_type: 'receipt', relative_path: path.split('/').pop(), created_on: '2026-11-26', entry_id: 11, finance_scope: 'private', owner_user_key: 'user-a' };
  const source = sourceDb(document);
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, fileSystem: fs, householdId: 7 }).create();
  assert.equal(snapshot.documents.length, 1);
  assert.equal(snapshot.documents[0].sizeBytes, bytes.length);
  assert.equal(snapshot.documents[0].sha256, hex(bytes));
  assert.equal(snapshot.settings.tables.shopping_items.length, 1);
  assert.equal(snapshot.settings.tables.vehicle_plans.length, 1);
  assert.equal(snapshot.settings.tables.family_plans.length, 1);
  assert.equal(snapshot.settings.tables.pets.length, 1);
  assert.equal(snapshot.settings.tables.financial_accounts[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.loans[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.savings_goals[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.future_scenarios[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.entries[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.budgets[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.local_documents[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.recurring_costs[0].owner_user_key, 'user-a');
  assert.equal(snapshot.settings.tables.recurring_incomes[0].amount_cents, 250000);

  const restoredFiles = fileSystemFor(Uint8Array.from([9])).fs;
  const restoredDb = restoreDb();
  const result = await createLocalCloudRestoreAdapter({ db: restoredDb, fileSystem: restoredFiles, householdId: 7 }).apply(snapshot, { explicitConfirmation: true });
  assert.equal(result.restored, true);
  assert.ok(restoredDb.inserted.some(row => row.sql.startsWith('INSERT INTO local_documents')));
  assert.deepEqual(restoredDb.inserted.find(row => row.sql.startsWith('INSERT INTO merchant_category_preferences(')).args, [7, 9, 1, 'private', 'user-a', '2026-10-01']);
  const restoredCategory = restoredDb.inserted.find(row => row.sql.startsWith('INSERT INTO categories('));
  assert.deepEqual(restoredCategory.args, [1, 'Test', null, 7, '2026-10-01']);
  assert.ok(restoredDb.inserted.some(row => row.sql.startsWith('INSERT INTO shopping_items')));
  assert.ok(restoredDb.inserted.some(row => row.sql.startsWith('INSERT INTO vehicle_plans')));
  assert.ok(restoredDb.inserted.some(row => row.sql.startsWith('INSERT INTO family_plans')));
  assert.ok(restoredDb.inserted.some(row => row.sql.startsWith('INSERT INTO pets')));
  for (const table of ['recurring_costs', 'recurring_incomes', 'financial_accounts', 'loans', 'savings_goals', 'entries', 'budgets', 'local_documents', 'future_scenarios']) {
    assert.ok(restoredDb.inserted.some(row => row.sql.startsWith(`INSERT INTO ${table}(`) && row.sql.includes('finance_scope,owner_user_key')), `Scope-Spalten fehlen bei ${table}`);
  }
  assert.equal(restoredDb.inserted.filter(row => row.sql.includes('UPDATE ') && row.sql.includes('finance_scope')).length, 0, 'Scope darf nicht nachgelagert ausserhalb des Restore-Transaktionsblocks gesetzt werden');
  const restoredPath = `${restoredFiles.receiptsRoot}${document.relative_path}`;
  const restoredEncoded = await restoredFiles.readAsStringAsync(restoredPath, { encoding: 'base64' });
  assert.deepEqual(Uint8Array.from(Buffer.from(restoredEncoded, 'base64')), bytes);
  assert.equal(hex(Uint8Array.from(Buffer.from(restoredEncoded, 'base64'))), snapshot.documents[0].sha256);
  assert.equal(files.get(`${fs.receiptsRoot}${document.relative_path}`), toBase64(bytes));
});

test('restore rejects document hash tampering before opening the write path', async () => {
  const bytes = Uint8Array.from([1, 2, 3]);
  const { fs } = fileSystemFor(bytes);
  const source = sourceDb({ id: 91, household_id: 7, name: 'synthetic.pdf', mime_type: 'application/pdf', document_type: 'receipt', relative_path: '7_1700000000000_abcdef.pdf', created_on: '2026-11-26', entry_id: 11 });
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, fileSystem: fs, householdId: 7 }).create();
  snapshot.documents[0].sha256 = '0'.repeat(64);
  const db = restoreDb();
  await assert.rejects(() => createLocalCloudRestoreAdapter({ db, fileSystem: fs, householdId: 7 }).apply(snapshot, { explicitConfirmation: true }), /Hash|Größe/);
  assert.equal(db.inserted.length, 0);
});

test('restore rejects invalid finance scope and owner metadata before staging files', async () => {
  const bytes = Uint8Array.from([7, 8, 9]);
  const { fs } = fileSystemFor(bytes);
  const document = { id: 91, household_id: 7, name: 'synthetic.pdf', mime_type: 'application/pdf', document_type: 'receipt', relative_path: '7_1700000000000_abcdef.pdf', created_on: '2026-11-26', entry_id: 11 };
  const snapshot = await createLocalCloudSnapshotAdapter({ db: sourceDb(document), fileSystem: fs, householdId: 7 }).create();
  const db = restoreDb();
  snapshot.settings.tables.entries[0].finance_scope = 'unknown';
  await assert.rejects(() => createLocalCloudRestoreAdapter({ db, fileSystem: fs, householdId: 7 }).apply(snapshot, { explicitConfirmation: true }), /Finanzbereich/);
  assert.equal(db.inserted.length, 0);
  snapshot.settings.tables.entries[0].finance_scope = 'private';
  snapshot.settings.tables.entries[0].owner_user_key = 'x'.repeat(121);
  await assert.rejects(() => createLocalCloudRestoreAdapter({ db, fileSystem: fs, householdId: 7 }).preview(snapshot), /Besitzer/);
});

test('restore writes and verifies files before changing SQLite', async () => {
  const bytes = Uint8Array.from([4, 5, 6]);
  const { fs: sourceFs } = fileSystemFor(bytes);
  const document = { id: 91, household_id: 7, name: 'synthetic.pdf', mime_type: 'application/pdf', document_type: 'receipt', relative_path: '7_1700000000000_abcdef.pdf', created_on: '2026-11-26', entry_id: 11 };
  const source = sourceDb(document);
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, fileSystem: sourceFs, householdId: 7 }).create();
  let writes = 0;
  const failingBase = {
    documentDirectory: 'file:///private/app/',
    async getInfoAsync() { return { exists: false, isDirectory: false }; },
    async readAsStringAsync() { throw new Error('read must not be reached'); },
    async makeDirectoryAsync() {},
    async writeAsStringAsync() { writes += 1; throw new Error('synthetic write failure'); },
  };
  const failingFs = createSecureCloudFileSystem({ fileSystem: failingBase, householdId: 7 });
  const db = restoreDb();
  await assert.rejects(() => createLocalCloudRestoreAdapter({ db, fileSystem: failingFs, householdId: 7 }).apply(snapshot, { explicitConfirmation: true }), /synthetic write failure/);
  assert.equal(writes, 1);
  assert.equal(db.inserted.length, 0);
});

test('restore rolls local files back when SQLite fails after file staging', async () => {
  const sourceBytes = Uint8Array.from([1, 2, 3, 4]);
  const { fs: sourceFs } = fileSystemFor(sourceBytes);
  const document = { id: 91, household_id: 7, name: 'synthetic.pdf', mime_type: 'application/pdf', document_type: 'receipt', relative_path: '7_1700000000000_abcdef.pdf', created_on: '2026-11-26', entry_id: 11 };
  const snapshot = await createLocalCloudSnapshotAdapter({ db: sourceDb(document), fileSystem: sourceFs, householdId: 7 }).create();
  const root = 'file:///private/app/';
  const path = `${root}receipts/${document.relative_path}`;
  const files = new Map([[path, toBase64(Uint8Array.from([9, 9]))]]);
  const base = {
    documentDirectory: root,
    async getInfoAsync(uri) { const encoded = files.get(uri); return encoded ? { exists: true, isDirectory: false, size: Buffer.from(encoded, 'base64').length, uri } : { exists: false, isDirectory: false, uri }; },
    async readAsStringAsync(uri) { return files.get(uri); },
    async makeDirectoryAsync() {},
    async writeAsStringAsync(uri, encoded) { files.set(uri, encoded); },
    async deleteAsync(uri) { files.delete(uri); },
  };
  const restoreFs = createSecureCloudFileSystem({ fileSystem: base, householdId: 7 });
  const failingDb = {
    async execAsync() {},
    async getAllAsync() { return [{ name: 'term_months' }, { name: 'annual_interest_percent' }, { name: 'start_date' }]; },
    async getFirstAsync() { return null; },
    async withExclusiveTransactionAsync() { throw new Error('synthetic SQLite failure'); },
  };
  await assert.rejects(() => createLocalCloudRestoreAdapter({ db: failingDb, fileSystem: restoreFs, householdId: 7 }).apply(snapshot, { explicitConfirmation: true }), /synthetic SQLite failure/);
  assert.equal(files.get(path), toBase64(Uint8Array.from([9, 9])));
});

test('snapshot carries the authenticated encrypted-payload queue separately from booking idempotency keys', async () => {
  const source = sourceDb(null);
  source.tables.booking_operation_keys = [{ household_id: 7, operation_type: 'entry', operation_key: 'operation-1', payload_signature: 'synthetic-signature', result_id: 11 }];
  const bundle = { version: 1, owner: 'user-a', entries: [{ id: '00000000-0000-4000-8000-000000000001', kind: 'personal', householdId: null, createdAt: '2026-12-11T09:00:00.000Z', payload: { request_id: '00000000-0000-4000-8000-000000000001', amount_cents: -1234, booked_on: '2026-12-11', merchant: 'Synthetikmarkt', category: 'Lebensmittel' } }], conflicts: [] };
  const store = { async export(owner) { assert.equal(owner, 'user-a'); return bundle; }, async preview(owner, value) { assert.equal(owner, 'user-a'); assert.equal(value.entries.length, 1); return { entries: 1, conflicts: 0 }; }, async beginRestore(owner, restoreId) { assert.equal(owner, 'user-a'); assert.equal(restoreId, 'restore-1'); return { blocked: true }; }, async merge(owner, value) { assert.equal(owner, 'user-a'); assert.equal(value.entries.length, 1); return { added: 1, alreadyPresent: 0, conflicts: 0 }; }, async completeRestore(owner, restoreId) { assert.equal(owner, 'user-a'); assert.equal(restoreId, 'restore-1'); return { released: true }; } };
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, householdId: 7, owner: 'user-a', pendingSyncStore: store }).create();
  assert.deepEqual(snapshot.outbox, source.tables.booking_operation_keys);
  assert.deepEqual(snapshot.pendingSync, bundle);
  const restore = createLocalCloudRestoreAdapter({ db: restoreDb(), householdId: 7, owner: 'user-a', pendingSyncStore: store });
  assert.deepEqual((await restore.preview(snapshot)).counts.pendingSync, 1);
  const result = await restore.apply(snapshot, { explicitConfirmation: true, restoreId: 'restore-1' });
  assert.deepEqual(result.pendingSync, { added: 1, alreadyPresent: 0, conflicts: 0 });
});

test('pending queue restore rejects another authenticated owner before changing app data', async () => {
  const source = sourceDb(null);
  const bundle = { version: 1, owner: 'account-a', entries: [], conflicts: [] };
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, householdId: 7, owner: 'account-a', pendingSyncStore: { export: async () => bundle } }).create();
  const db = restoreDb();
  const restore = createLocalCloudRestoreAdapter({ db, householdId: 7, owner: 'account-b', pendingSyncStore: { preview: async () => ({ entries: 0, conflicts: 0 }), merge: async () => { throw new Error('must not merge'); } } });
  await assert.rejects(restore.preview(snapshot), /anderes oder nicht angemeldetes Konto/);
  await assert.rejects(restore.apply(snapshot, { explicitConfirmation: true }), /anderes oder nicht angemeldetes Konto/);
  assert.equal(db.inserted.length, 0);
});

test('retry after household-table restore interruption keeps imported queue IDs exactly once', async () => {
  const id = '00000000-0000-4000-8000-000000000002';
  const bundle = { version: 1, owner: 'user-retry', entries: [{ id, kind: 'personal', householdId: null, createdAt: '2026-12-11T09:00:00.000Z', payload: { request_id: id, amount_cents: 500 } }], conflicts: [] };
  const source = sourceDb(null);
  const snapshot = await createLocalCloudSnapshotAdapter({ db: source, householdId: 7, owner: 'user-retry', pendingSyncStore: { export: async () => bundle } }).create();
  const imported = new Map();
  let blockedByRestore = false;
  const pendingSyncStore = { preview: async () => ({ entries: 1, conflicts: 0 }), async beginRestore(owner, restoreId) { assert.equal(owner, 'user-retry'); blockedByRestore = true; return { blocked: true }; }, async merge(owner, value) { assert.equal(owner, 'user-retry'); let added = 0; for (const item of value.entries) if (!imported.has(item.id)) { imported.set(item.id, item); added += 1; } return { added, alreadyPresent: value.entries.length - added, conflicts: 0 }; }, async completeRestore(owner, restoreId) { assert.equal(owner, 'user-retry'); blockedByRestore = false; return { released: true }; } };
  const failedDb = { async execAsync() {}, async getAllAsync() { return []; }, async getFirstAsync() { return null; }, async withExclusiveTransactionAsync() { throw new Error('synthetic household restore interruption'); } };
  const failedRestore = createLocalCloudRestoreAdapter({ db: failedDb, householdId: 7, owner: 'user-retry', pendingSyncStore });
  await assert.rejects(failedRestore.apply(snapshot, { explicitConfirmation: true, restoreId: 'backup-retry' }), /synthetic household restore interruption/);
  assert.equal(imported.size, 1);
  assert.equal(blockedByRestore, true, 'sync stays held while the household restore is incomplete');
  const retryRestore = createLocalCloudRestoreAdapter({ db: restoreDb(), householdId: 7, owner: 'user-retry', pendingSyncStore });
  const result = await retryRestore.apply(snapshot, { explicitConfirmation: true, restoreId: 'backup-retry' });
  assert.equal(result.pendingSync.added, 0);
  assert.equal(imported.size, 1);
  assert.equal(blockedByRestore, false, 'sync is released only after the household transaction succeeds');
});
