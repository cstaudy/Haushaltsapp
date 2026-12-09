import assert from 'node:assert/strict';
import test from 'node:test';
import { belongsToFinanceScope, buildFinanceSummary, recurringPlanDueDateInMonth, recurringPlanDueInMonth } from './financeContext.mjs';

test('private and shared rows never mix in the financial summary', () => {
  const summary = buildFinanceSummary({
    scope: 'private',
    month: '2026-10',
    accounts: [{ id: 1, balance_cents: 100000, visibility: 'private' }, { id: 2, balance_cents: 500000, visibility: 'shared' }],
    entries: [{ kind: 'income', amount_cents: 300000, booked_on: '2026-10-01', visibility: 'private' }, { kind: 'expense', amount_cents: 100000, booked_on: '2026-10-04', visibility: 'private' }, { kind: 'income', amount_cents: 900000, booked_on: '2026-09-01', visibility: 'private' }, { kind: 'expense', amount_cents: 50000, booked_on: '2026-10-05', visibility: 'shared' }],
    recurringPlans: [{ id: 1, name: 'Miete', amount_cents: 80000, interval_months: 1, first_due_on: '2026-10-01', visibility: 'private' }, { id: 2, name: 'Versicherung', amount_cents: 120000, interval_months: 3, first_due_on: '2026-10-15', visibility: 'private' }],
    pets: [{ name: 'Milo', monthly_cents: 10000, visibility: 'private' }],
  });
  assert.equal(summary.currentAccountBalanceCents, 100000);
  assert.equal(summary.monthlySurplusCents, 200000);
  assert.equal(summary.actualIncomeCents, 300000);
  assert.equal(summary.openFixedCostsCents, 200000);
  assert.equal(summary.availableAccountCents, -100000);
  assert.equal(summary.reservedMoneyCents, 210000);
  assert.equal(summary.availableAfterReservesCents, -110000);
  assert.equal(summary.projectedMonthlySurplusCents, -10000);
  assert.equal(summary.visibleEntries.length, 3);
  assert.equal(buildFinanceSummary({ scope: 'shared', month: '2026-10', accounts: [{ balance_cents: 500000, visibility: 'shared' }], entries: [{ kind: 'expense', amount_cents: 50000, visibility: 'shared' }] }).currentAccountBalanceCents, 500000);
});

test('unknown scope rows are excluded unless explicitly marked as trusted local data', () => {
  const row = { id: 9, balance_cents: 400000 };
  assert.equal(buildFinanceSummary({ scope: 'private', month: '2026-10', accounts: [row] }).currentAccountBalanceCents, 0);
  assert.equal(buildFinanceSummary({ scope: 'private', month: '2026-10', accounts: [{ ...row, source: 'local-device' }], allowUnscopedLocal: true }).currentAccountBalanceCents, 400000);
  assert.equal(buildFinanceSummary({ scope: 'private', month: '2026-10', accounts: [row], allowUnscopedLocal: () => true }).currentAccountBalanceCents, 400000);
  assert.equal(belongsToFinanceScope(row, 'private'), false);
});

test('private summaries honor the authenticated local owner key', () => {
  const summary = buildFinanceSummary({
    scope: 'private',
    ownerUserKey: 'user-a',
    month: '2026-11',
    accounts: [
      { id: 1, balance_cents: 125000, finance_scope: 'private', owner_user_key: 'user-a' },
      { id: 2, balance_cents: 900000, finance_scope: 'private', owner_user_key: 'user-b' },
      { id: 3, balance_cents: 500000, finance_scope: 'shared', owner_user_key: 'household' },
    ],
    entries: [
      { kind: 'income', amount_cents: 220000, booked_on: '2026-11-01', finance_scope: 'private', owner_user_key: 'user-a' },
      { kind: 'income', amount_cents: 990000, booked_on: '2026-11-01', finance_scope: 'private', owner_user_key: 'user-b' },
    ],
  });
  assert.equal(summary.currentAccountBalanceCents, 125000);
  assert.equal(summary.actualIncomeCents, 220000);
  assert.equal(summary.visibleAccounts.length, 1);
  assert.equal(summary.visibleEntries.length, 1);
});

test('paid recurring costs are matched and not subtracted again', () => {
  const summary = buildFinanceSummary({ scope: 'private', month: '2026-10', accounts: [{ balance_cents: 100000, visibility: 'private' }], entries: [{ id: 8, kind: 'expense', amount_cents: 80000, booked_on: '2026-10-02', description: 'Miete', visibility: 'private' }], recurringPlans: [{ id: 1, name: 'Miete', amount_cents: 80000, interval_months: 1 }] });
  assert.equal(summary.openFixedCostsCents, 0);
  assert.equal(summary.monthlySurplusCents, -80000);
  assert.equal(summary.availableAccountCents, 100000);
});

test('recurring income stays forecast-only and respects scope and due anchors', () => {
  const summary = buildFinanceSummary({
    scope: 'private',
    ownerUserKey: 'user-a',
    month: '2026-11',
    accounts: [{ balance_cents: 500000, finance_scope: 'private', owner_user_key: 'user-a' }],
    entries: [{ kind: 'income', amount_cents: 200000, booked_on: '2026-11-01', finance_scope: 'private', owner_user_key: 'user-a' }],
    recurringIncomes: [
      { id: 1, name: 'Gehalt', amount_cents: 250000, interval_months: 1, first_due_on: '2026-01-01', finance_scope: 'private', owner_user_key: 'user-a' },
      { id: 2, name: 'Fremder Bonus', amount_cents: 100000, interval_months: 1, first_due_on: '2026-11-01', finance_scope: 'private', owner_user_key: 'user-b' },
      { id: 3, name: 'Quartalsbonus', amount_cents: 60000, interval_months: 3, first_due_on: '2026-10-15', finance_scope: 'private', owner_user_key: 'user-a' },
    ],
  });
  assert.equal(summary.actualIncomeCents, 200000);
  assert.equal(summary.plannedIncomeCents, 270000);
  assert.equal(summary.duePlannedIncomeCents, 250000);
  assert.equal(summary.visibleRecurringIncomes.length, 2);
  assert.equal(summary.projectedWithPlannedIncomeCents, 470000);
});

test('monthly, quarterly and yearly due dates are deterministic', () => {
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 1, firstDueOn: '2026-11-01' }, '2026-11'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3, firstDueOn: '2026-10-10' }, '2026-10'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3, firstDueOn: '2026-10-10' }, '2026-11'), false);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 12, firstDueOn: '2026-01-15' }, '2026-01'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 12, firstDueOn: '2026-01-15' }, '2026-12'), false);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3, firstDueOn: '2026-11-15' }, '2026-10'), false);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3, firstDueOn: '2026-11-15' }, '2026-11'), true);
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 3, firstDueOn: '2026-11-15' }, '2027-02'), true);
  assert.equal(recurringPlanDueDateInMonth({ intervalMonths: 12, firstDueOn: '2026-02-28', dayOfMonth: 31 }, '2027-02'), '2027-02-28');
  assert.equal(recurringPlanDueInMonth({ intervalMonths: 12 }, '2026-01'), false);
  assert.throws(() => recurringPlanDueInMonth({ intervalMonths: 12, firstDueOn: '2026-02-31' }, '2026-02'), /Fälligkeitsanker/);
  assert.equal(belongsToFinanceScope({ visibility: 'private_shared_funds' }, 'private'), false);
});

test('paid monthly cost does not consume future annual, loan or pet reserves', () => {
  const summary = buildFinanceSummary({
    scope: 'private',
    month: '2026-11',
    accounts: [{ balance_cents: 1000000, visibility: 'private' }],
    entries: [
      { id: 1, kind: 'income', amount_cents: 300000, booked_on: '2026-11-01', description: 'Gehalt', visibility: 'private' },
      { id: 2, kind: 'expense', amount_cents: 120000, booked_on: '2026-11-05', description: 'Monatskosten', visibility: 'private' },
    ],
    recurringPlans: [
      { id: 1, name: 'Monatskosten', amount_cents: 120000, interval_months: 1, first_due_on: '2026-11-05', visibility: 'private' },
      { id: 2, name: 'Jahresversicherung', amount_cents: 1200000, interval_months: 12, first_due_on: '2027-01-10', visibility: 'private' },
    ],
    loans: [{ id: 3, name: 'Kreditrate', monthly_payment_cents: 50000, day_of_month: 15, first_due_on: '2026-11-15', visibility: 'private' }],
    pets: [{ name: 'Milo', monthly_cents: 10000, quarterly_cents: 30000, yearly_cents: 120000, visibility: 'private' }],
  });
  assert.equal(summary.matchedReserveCents, 120000);
  assert.equal(summary.plannedReserveCents, 300000);
  assert.equal(summary.duePlanReserveCents, 170000);
  assert.equal(summary.plannedOnlyReserveCents, 130000);
  assert.equal(summary.openFixedCostsCents, 50000);
  assert.equal(summary.reservedMoneyCents, 180000);
  assert.equal(summary.availableAfterReservesCents, 820000);
  assert.equal(summary.monthlySurplusCents, 180000);
  assert.equal(summary.projectedMonthlySurplusCents, 0);
});
