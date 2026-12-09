import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveNavigation } from './navigationState.mjs';

test('returning to overview keeps the selected shared finance scope', () => {
  assert.deepEqual(resolveNavigation('overview', 'shared'), { page: 'overview', financeScope: 'shared' });
});

test('selecting shared area changes both page and finance scope', () => {
  assert.deepEqual(resolveNavigation('shared', 'private'), { page: 'shared', financeScope: 'shared' });
});

test('ordinary navigation preserves either finance scope', () => {
  for (const financeScope of ['private', 'shared']) {
    assert.deepEqual(resolveNavigation('accounts', financeScope), { page: 'accounts', financeScope });
  }
});
