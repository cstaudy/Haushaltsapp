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

test('Finanzen opens its own hub without changing the selected scope', () => {
  assert.deepEqual(resolveNavigation('finances', 'private'), { page: 'finances', financeScope: 'private' });
  assert.deepEqual(resolveNavigation('finances', 'shared'), { page: 'finances', financeScope: 'shared' });
});

test('switching explicitly to private finances clears the shared context', () => {
  assert.deepEqual(resolveNavigation('private', 'shared'), { page: 'overview', financeScope: 'private' });
});
