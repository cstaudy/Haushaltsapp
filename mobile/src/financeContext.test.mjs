import assert from 'node:assert/strict';
import test from 'node:test';
import { belongsToFinanceScope, buildFinanceSummary, recurringPlanDueInMonth } from './financeContext.mjs';

test('private and shared rows never mix in the financial summary', () => {
  const summary = buildFinanceSummary({
    scope: 'private',
    month: '2026-10',
    accounts: [{ id: 1, balance_cents: 100000, visibility: 'private' }, { id: 2, balance_cents: 500000, visibility: 'shared' }],
    entries: [{ kind: 'income', amount_cents: 300000, booked_on: '2026-10-01', visibility: 'private' }, { kind: 'expense', amount_cents: 100000, booked_on: '2026-10-04', visibility: 'private' }, { kind: 'income', amount_cents: 900000, booked_on: '2026-09-01', visibility: 'private' }, { kind: 'expense', amount_cents: 50000, booked_on: '2026-10-05', visibility: 'shared' }],
    recurringPlans: [{ id: 1, name: 'Miete', amount_cents: 80000, interval_months: 1 }, { id: 2, name: 'Versicherung', amount_cents: 120000, interval_months: 3 }],
    pets: [{ name: 'Milo', monthly_cents: 10000 }],
  });
  assert.equal(summary.currentAccountBalanceCents, 100000);
  assert.equal(summary.monthlySurplusCents, 200000);
  assert.equal(summary.actualIncomeCents, 300000);
  assert.equal(summary.openFixedCostsCents, 200000);
  assert.equal(summary.availableAccountCents, -100000);
  assert.equal(summary.visibleEntries.length, 3);
  assert.equal(buildFinanceSummary({ scope: 'shared', month: '2026-10', accounts: [{ balance_cents: 500000, visibility: 'shared' }], entries: [{ kind: 'expense', amount_cents: 50000, visibility: 'shared' }] }).currentAccountBalanceCents, 500000);
});

test('paid recurring costs are matched and not subtracted again', () => {
  const summary = buildFinanceSummary({ scope: 'private', month: '2026-10', accounts: [{ balance_cents: 100000, visibility: 'private' }], entries: [{ id: 8, kind: 'expense', amount_cents: 80000, booked_on: '2026-10-02', description: 'Miete', visibility: 'private' }], recurringPlans: [{ id: 1, name: 'Miete', amount_cents: 80000, interval_months: 1 }] });
  assert.equal(summary.openFixedCostsCents, 0);
  assert.equal(summary.monthlySurplusCents, -80000);
  assert.equal(summary.availableAccountCents, 100000);
});

test('monthly, quarterly and yearly due dates are deterministic', () => {
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 1 }, '2026-11'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3 }, '2026-10'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3 }, '2026-11'), false);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 12 }, '2026-01'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 12 }, '2026-12'), false);
  assert.equal(belongsToFinanceScope({ visibility: 'private_shared_funds' }, 'private'), false);
});
