import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_HOME_MODULE_ENABLED, defaultHomeModuleOrder, isHomeModuleEnabledByDefault, moveHomeModule, moveHomeModuleBefore, normalizeHomeModuleOrder } from './homeModuleLayout.mjs';

test('default home is compact and leaves optional modules available', () => {
  assert.deepEqual(Object.entries(DEFAULT_HOME_MODULE_ENABLED).filter(([, enabled]) => enabled).map(([key]) => key), ['accounts', 'fixed', 'journal']);
  assert.equal(isHomeModuleEnabledByDefault('loans'), false);
  assert.equal(isHomeModuleEnabledByDefault('budgets'), false);
  assert.equal(isHomeModuleEnabledByDefault('pets'), false);
});

test('home module order is normalized without duplicates or unknown modules', () => {
  assert.deepEqual(normalizeHomeModuleOrder(['goals', 'unknown', 'goals', 'accounts']), ['goals', 'accounts', 'loans', 'fixed', 'budgets', 'journal', 'analysis', 'pets']);
});

test('home modules can be moved with accessible directional controls', () => {
  const order = defaultHomeModuleOrder();
  assert.equal(moveHomeModule(order, 'loans', 'up')[0], 'loans');
  assert.equal(moveHomeModule(order, 'accounts', 'up')[0], 'accounts');
  assert.equal(moveHomeModule(order, 'pets', 'down').at(-1), 'pets');
});

test('home modules can be reordered by a web drag target', () => {
  assert.deepEqual(moveHomeModuleBefore(['accounts', 'fixed', 'goals'], 'goals', 'accounts').slice(0, 3), ['goals', 'accounts', 'fixed']);
});
