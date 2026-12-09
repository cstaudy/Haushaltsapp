import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSettlement, forecastLoanRepayment, forecastScenario, monthlyExpectedIncomeCents, monthlyReserveCents, reconcileRecurringPlanActuals, summarizeMonthlyTrends, summarizePetPlans, summarizePlanActual, summarizeRecurringIncomes, summarizeRecurringPlans } from './phase4Planning.mjs';

test('quarterly and yearly plans calculate annual costs and rounded monthly reserves', () => {
  assert.equal(monthlyReserveCents(10000, 3), 3334);
  assert.equal(monthlyReserveCents(120000, 12), 10000);
  const summary = summarizeRecurringPlans([
    { name: 'Versicherung', amountCents: 12000, intervalMonths: 12 },
    { name: 'Wartung', amountCents: 10000, intervalMonths: 3, annualExtraCents: 1200 },
  ]);
  assert.equal(summary.annualCents, 53200);
  assert.equal(summary.monthlyReserveCents, 4434);
  assert.equal(summary.byInterval[3].count, 1);
});
test('recurring income plans calculate transparent monthly expectations', () => {
  assert.equal(monthlyExpectedIncomeCents(60000, 3), 20000);
  const summary = summarizeRecurringIncomes([{ name: 'Gehalt', amountCents: 250000, intervalMonths: 1 }, { name: 'Bonus', amountCents: 60000, intervalMonths: 3 }]);
  assert.equal(summary.annualCents, 3240000);
  assert.equal(summary.monthlyExpectedCents, 270000);
  assert.equal(summary.byInterval[3].count, 1);
  assert.throws(() => summarizeRecurringIncomes([{ name: 'Ohne Betrag', amountCents: 0 }]), /Betrag/);
});
test('settlement supports equal, percentage and individual cent splits', () => {
  const equal = calculateSettlement({ amountCents: 10001, payerId: 'a', memberIds: ['a', 'b'], mode: 'equal' });
  assert.deepEqual(equal.owed, { a: 5001, b: 5000 });
  assert.deepEqual(equal.transfers, [{ from: 'b', to: 'a', cents: 5000 }]);
  const percentage = calculateSettlement({ amountCents: 10000, payerId: 'a', memberIds: ['a', 'b'], mode: 'percentage', shares: { a: 25, b: 75 } });
  assert.deepEqual(percentage.transfers, [{ from: 'b', to: 'a', cents: 7500 }]);
  const individual = calculateSettlement({ amountCents: 1234, payerId: 'b', memberIds: ['a', 'b'], mode: 'amounts', shares: { a: 500, b: 734 } });
  assert.deepEqual(individual.transfers, [{ from: 'a', to: 'b', cents: 500 }]);
  assert.throws(() => calculateSettlement({ amountCents: 10, payerId: 'a', memberIds: ['a', 'b'], mode: 'percentage', shares: { a: 20, b: 20 } }), /100/);
});

test('pet plans and future scenarios stay cent based', () => {
  const pets = summarizePetPlans([{ name: 'Milo', monthlyCents: 5000, quarterlyCents: 3000, yearlyCents: 12000, annualExtraCents: 6000 }]);
  assert.equal(pets.annualCents, 90000);
  assert.equal(pets.monthlyReserveCents, 7500);
  const scenario = forecastScenario({ startingBalanceCents: 100000, monthlyIncomeCents: 200000, monthlyExpenseCents: 120000, monthlyReserveCents: 10000, months: 3 });
  assert.equal(scenario.endingBalanceCents, 310000);
  assert.equal(scenario.rows[2].deltaCents, 70000);
  assert.equal(forecastScenario({ startingBalanceCents: 100000, monthlyIncomeCents: 0, monthlyExpenseCents: 0, months: 1, annualGrowthBps: -1200 }).endingBalanceCents, 99000);
});

test('loan repayment forecast separates interest and principal in cents', () => {
  const forecast = forecastLoanRepayment({ remainingCents: 100000, monthlyPaymentCents: 10000, annualInterestPercent: 12, termMonths: 20 });
  assert.equal(forecast.rows[0].interestCents, 1000);
  assert.equal(forecast.rows[0].principalCents, 9000);
  assert.equal(forecast.rows[0].remainingCents, 91000);
  assert.equal(forecast.fullyRepaid, true);
  assert.equal(forecast.remainingCents, 0);
  assert.equal(forecast.totalPaymentCents, 105898);
  const termLimited = forecastLoanRepayment({ remainingCents: 100000, monthlyPaymentCents: 10000, termMonths: 5 });
  assert.equal(termLimited.fullyRepaid, false);
  assert.equal(termLimited.remainingCents, 50000);
  assert.throws(() => forecastLoanRepayment({ remainingCents: 100000, monthlyPaymentCents: 500, annualInterestPercent: 12 }), /Zinsen/);
});

test('monthly trends are chronological and expose expense changes', () => {
  const trends = summarizeMonthlyTrends([
    { booked_on: '2026-02-03', kind: 'expense', amount_cents: 500 },
    { booked_on: '2026-01-03', kind: 'income', amount_cents: 2000 },
    { booked_on: '2026-02-04', kind: 'income', amount_cents: 3000 },
  ]);
  assert.deepEqual(trends.map(row => row.month), ['2026-01', '2026-02']);
  assert.equal(trends[1].netCents, 2500);
  assert.equal(trends[1].changeCents, 500);
});

test('plan and actual totals remain separate and expose future-only availability', () => {
  assert.deepEqual(summarizePlanActual({ actualIncomeCents: 250000, actualExpenseCents: 120000, plannedOnlyCents: 30000 }), {
    actualIncomeCents: 250000,
    actualExpenseCents: 120000,
    plannedOnlyCents: 30000,
    availableCents: 100000,
    hasShortfall: false,
  });
  assert.equal(summarizePlanActual({ actualIncomeCents: 100, actualExpenseCents: 0, plannedOnlyCents: 101 }).hasShortfall, true);
  assert.throws(() => summarizePlanActual({ actualIncomeCents: 100, actualExpenseCents: -1 }), /Ist-Ausgaben/);
});

test('recurring plan reconciliation avoids exact fixed-cost double counting', () => {
  const result = reconcileRecurringPlanActuals({
    month: '2026-11',
    plans: [{ id: 7, name: 'Miete', amountCents: 79000, intervalMonths: 1 }],
    entries: [{ id: 101, booked_on: '2026-11-02', kind: 'expense', amount_cents: 79000, description: 'Miete' }],
  });
  assert.equal(result.monthlyPlanCents, 79000);
  assert.equal(result.matchedReserveCents, 79000);
  assert.equal(result.plannedOnlyCents, 0);
  assert.equal(result.matched[0].method, 'exact-name-and-amount');
  assert.equal(result.possibleDuplicates.length, 0);
});

test('ambiguous same-amount expenses remain visible instead of being auto-subtracted', () => {
  const result = reconcileRecurringPlanActuals({
    month: '2026-11',
    plans: [{ id: 'abo', name: 'Streaming', amountCents: 1490, intervalMonths: 1 }],
    entries: [{ id: 102, booked_on: '2026-11-03', kind: 'expense', amount_cents: 1490, description: 'Fremde Buchung' }],
  });
  assert.equal(result.matched.length, 0);
  assert.equal(result.plannedOnlyCents, 1490);
  assert.deepEqual(result.possibleDuplicates[0].entryIds, [102]);
});

test('yearly actual payments cannot remove more than one monthly reserve', () => {
  const result = reconcileRecurringPlanActuals({
    month: '2026-11',
    plans: [{ id: 8, name: 'Versicherung', amountCents: 120000, intervalMonths: 12 }],
    entries: [{ id: 103, booked_on: '2026-11-15', kind: 'expense', amount_cents: 120000, description: 'Versicherung' }],
  });
  assert.equal(result.monthlyPlanCents, 10000);
  assert.equal(result.matchedReserveCents, 10000);
  assert.equal(result.plannedOnlyCents, 0);
});
