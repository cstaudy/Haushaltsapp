'use strict';

const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const test = require('node:test');

test('finance summary handles a large synthetic booking set within the local budget', async () => {
  const { buildFinanceSummary } = await import('../mobile/src/financeContext.mjs');
  const entries = Array.from({ length: 10_000 }, (_, index) => ({
    id: index + 1,
    kind: index % 5 === 0 ? 'income' : 'expense',
    amount_cents: 1000 + ((index * 37) % 97) * 10,
    booked_on: `2026-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
    description: `Synthetische Buchung ${index + 1}`,
    visibility: 'private',
    owner_user_key: 'user-a',
  }));
  const accounts = Array.from({ length: 250 }, (_, index) => ({
    id: index + 1,
    balance_cents: 100_000 + index,
    visibility: 'private',
    owner_user_key: 'user-a',
  }));
  const recurringPlans = Array.from({ length: 36 }, (_, index) => ({
    id: index + 1,
    name: `Synthetischer Plan ${index + 1}`,
    amount_cents: 5000 + index * 100,
    interval_months: index % 3 === 0 ? 1 : index % 3 === 1 ? 3 : 12,
    first_due_on: '2026-01-15',
    visibility: 'private',
    owner_user_key: 'user-a',
  }));
  const loans = Array.from({ length: 24 }, (_, index) => ({
    id: index + 1,
    name: `Synthetischer Kredit ${index + 1}`,
    monthly_payment_cents: 12_000 + index * 25,
    day_of_month: 15,
    first_due_on: '2026-01-15',
    visibility: 'private',
    owner_user_key: 'user-a',
  }));
  const pets = Array.from({ length: 40 }, (_, index) => ({
    name: `Synthetisches Tier ${index + 1}`,
    monthly_cents: 1200 + index,
    quarterly_cents: 3000 + index,
    yearly_cents: 12_000 + index,
    visibility: 'private',
    owner_user_key: 'user-a',
  }));
  const input = { scope: 'private', ownerUserKey: 'user-a', month: '2026-11', accounts, entries, recurringPlans, loans, pets };

  buildFinanceSummary(input);
  const started = performance.now();
  const summary = buildFinanceSummary(input);
  const elapsedMs = performance.now() - started;

  assert.equal(summary.visibleEntries.length, entries.length);
  assert.equal(summary.visibleAccounts.length, accounts.length);
  assert.equal(summary.visiblePlans.length, recurringPlans.length);
  assert.equal(summary.visibleLoans.length, loans.length);
  assert.equal(summary.visiblePets.length, pets.length);
  assert.equal(summary.currentAccountBalanceCents, accounts.reduce((sum, row) => sum + row.balance_cents, 0));
  assert.ok(Number.isSafeInteger(summary.monthlySurplusCents));
  assert.ok(elapsedMs < 3000, `synthetic finance summary took ${elapsedMs.toFixed(1)} ms`);
});
