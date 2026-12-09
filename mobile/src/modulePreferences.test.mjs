import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeLegacyModuleRows, modulePreferenceScope, normalizeModuleUserKey } from './modulePreferences.mjs';

test('module preferences use a stable local identity by default', () => {
  assert.equal(normalizeModuleUserKey(), 'local-device');
  assert.equal(normalizeModuleUserKey('synthetic-user-2'), 'synthetic-user-2');
  assert.throws(() => normalizeModuleUserKey('bad user'), /Kennung/);
});

test('legacy household settings migrate only to the local device profile', () => {
  const legacy = [{ module_key: 'accounts', enabled: 1, position: 2 }];
  assert.deepEqual(mergeLegacyModuleRows([], legacy), [{ ...legacy[0], user_key: 'local-device' }]);
  assert.deepEqual(mergeLegacyModuleRows([], legacy, 'synthetic-user-2'), []);
  assert.deepEqual(mergeLegacyModuleRows([{ module_key: 'goals' }], legacy), [{ module_key: 'goals' }]);
});

test('module preference scope validates household and user identity', () => {
  assert.deepEqual(modulePreferenceScope(7, 'user-7'), { householdId: 7, userKey: 'user-7' });
  assert.throws(() => modulePreferenceScope(0), /Haushalt/);
});
