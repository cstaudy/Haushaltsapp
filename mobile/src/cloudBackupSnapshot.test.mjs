import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudSnapshot, validateCloudSnapshot } from './cloudBackupSnapshot.mjs';

test('mobile cloud snapshot includes every restore domain', () => {
  const snapshot = createCloudSnapshot({ finance: [{ id: 'f1' }], budgets: [{ id: 'budget-1' }], recurringBookings: [{ id: 'r1' }], settings: { detail: 'standard' } });
  assert.equal(snapshot.finance.length, 1);
  assert.equal(snapshot.budgets.length, 1);
  assert.equal(snapshot.recurringBookings.length, 1);
  assert.deepEqual(snapshot.settings, { detail: 'standard' });
  assert.equal(validateCloudSnapshot(snapshot), true);
});

test('mobile cloud snapshot rejects missing collections and non-object settings', () => {
  assert.throws(() => createCloudSnapshot({ accounts: null }), /Cloud-Backupfeld fehlt: accounts/);
  assert.throws(() => createCloudSnapshot({ settings: [] }), /App-Einstellungen/);
});

test('pending sync snapshot validates unique request identities and rejects credentials', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const entry = { id, kind: 'personal', householdId: null, createdAt: '2026-12-11T09:00:00.000Z', payload: { request_id: id, amount_cents: 100 } };
  const pendingSync = { version: 1, owner: 'user_1', entries: [entry], conflicts: [] };
  assert.equal(validateCloudSnapshot(createCloudSnapshot({ pendingSync })), true);
  assert.throws(() => createCloudSnapshot({ pendingSync: { ...pendingSync, entries: [{ ...entry, payload: { ...entry.payload, session_token: 'synthetic' } }] } }), /geheimnisfrei/);
  assert.throws(() => createCloudSnapshot({ pendingSync: { ...pendingSync, entries: [entry, entry] } }), /Ungültiger oder nicht geheimnisfreier/);
  assert.throws(() => createCloudSnapshot({ pendingSync: { ...pendingSync, owner: 'another user' } }), /Ungültige ausstehende/);
});
