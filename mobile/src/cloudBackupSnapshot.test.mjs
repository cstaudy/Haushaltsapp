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
