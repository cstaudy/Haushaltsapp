import test from 'node:test';
import assert from 'node:assert/strict';
import { mainTabForPage, resolveNavigation, resolveScopeSelection } from './navigationState.mjs';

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

test('changing the finance scope preserves the current page', () => {
  assert.deepEqual(resolveScopeSelection('finances', 'shared'), { page: 'finances', financeScope: 'shared' });
  assert.deepEqual(resolveScopeSelection('overview', 'private'), { page: 'overview', financeScope: 'private' });
  assert.deepEqual(resolveScopeSelection('journal', 'private'), { page: 'journal', financeScope: 'private' });
  assert.throws(() => resolveScopeSelection('finances', 'unknown'), /Unbekannter Finanzbereich/);
});

test('every page uses one central top-level navigation mapping', () => {
  const groups = {
    overview: ['overview'],
    finances: ['finances', 'shared', 'accounts', 'analysis', 'journal', 'setup'],
    capture: ['entry', 'documents'],
    planning: ['planning', 'fixed', 'budgets', 'loans', 'savings', 'pets', 'shopping', 'vehicles', 'family', 'jointplan'],
  };
  for (const [tab, pages] of Object.entries(groups)) {
    for (const page of pages) assert.equal(mainTabForPage(page), tab, `${page} should remain under ${tab}`);
  }
  for (const page of ['more', 'guide', 'categories', 'modules', 'modules2', 'settings', 'unknown']) {
    assert.equal(mainTabForPage(page), 'more', `${page} should remain under Mehr`);
  }
});
