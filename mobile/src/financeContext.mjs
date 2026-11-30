import { reconcileRecurringPlanActuals, summarizePetPlans, summarizeRecurringPlans } from './phase4Planning.mjs';

function scopeOf(row) {
  return row?.scope || row?.visibility || 'private';
}

export function belongsToFinanceScope(row, scope = 'private') {
  const value = scopeOf(row);
  if (scope === 'shared') return value === 'shared' || value === 'private_shared_funds';
  return value === 'private' || value === 'personal';
}

function monthNumber(month) {
  const value = Number(String(month).slice(5, 7));
  if (!Number.isInteger(value) || value < 1 || value > 12) throw new Error('Ungültiger Finanzmonat');
  return value;
}

export function recurringPlanDueInMonth(plan, month) {
  const interval = Number(plan?.intervalMonths || 1);
  if (![1, 3, 12].includes(interval)) throw new Error('Ungültiges Kostenintervall');
  return (monthNumber(month) - 1) % interval === 0;
}

export function buildFinanceSummary({ scope = 'private', month, accounts = [], entries = [], recurringPlans = [], loans = [], pets = [] } = {}) {
  const visibleAccounts = accounts.filter(row => belongsToFinanceScope(row, scope));
  const visibleEntries = entries.filter(row => belongsToFinanceScope(row, scope));
  const visiblePlans = recurringPlans.filter(row => belongsToFinanceScope(row, scope));
  const visibleLoans = loans.filter(row => belongsToFinanceScope(row, scope));
  const visiblePets = pets.filter(row => belongsToFinanceScope(row, scope));
  const monthEntries = visibleEntries.filter(row => typeof row?.booked_on === 'string' && row.booked_on.slice(0, 7) === month);
  const plans = [
    ...visiblePlans.map(plan => ({ id: plan.id, name: plan.name, amountCents: plan.amount_cents ?? plan.amountCents, intervalMonths: plan.interval_months ?? plan.intervalMonths ?? 1, annualExtraCents: plan.annual_extra_cents ?? plan.annualExtraCents ?? 0 })),
    ...visibleLoans.map(loan => ({ id: `loan-${loan.id}`, name: loan.name, amountCents: loan.monthly_payment_cents ?? loan.monthlyPaymentCents, intervalMonths: 1, annualExtraCents: 0 })),
  ];
  const actualIncomeCents = monthEntries.filter(row => row.kind === 'income').reduce((sum, row) => sum + Number(row.amount_cents || 0), 0);
  const actualExpenseCents = monthEntries.filter(row => row.kind === 'expense').reduce((sum, row) => sum + Number(row.amount_cents || 0), 0);
  const reconciliation = reconcileRecurringPlanActuals({ plans, entries: monthEntries, month });
  const matched = new Set(reconciliation.matched.map(row => String(row.planId)));
  const openFixedCostsCents = plans.filter(plan => recurringPlanDueInMonth(plan, month) && !matched.has(String(plan.id))).reduce((sum, plan) => sum + Number(plan.amountCents || 0), 0);
  const recurringSummary = summarizeRecurringPlans(plans);
  const petSummary = summarizePetPlans(visiblePets.map(pet => ({ name: pet.name, monthlyCents: pet.monthly_cents ?? pet.monthlyCents ?? 0, quarterlyCents: pet.quarterly_cents ?? pet.quarterlyCents ?? 0, yearlyCents: pet.yearly_cents ?? pet.yearlyCents ?? 0, annualExtraCents: pet.annual_extra_cents ?? pet.annualExtraCents ?? 0 })));
  const plannedReserveCents = recurringSummary.monthlyReserveCents + petSummary.monthlyReserveCents;
  const plannedOnlyReserveCents = Math.max(0, plannedReserveCents - reconciliation.matchedReserveCents);
  const currentAccountBalanceCents = visibleAccounts.reduce((sum, row) => sum + Number(row.balance_cents ?? row.balanceCents ?? 0), 0);
  return Object.freeze({
    scope,
    currentAccountBalanceCents,
    availableAccountCents: currentAccountBalanceCents - openFixedCostsCents,
    availableAfterReservesCents: currentAccountBalanceCents - openFixedCostsCents - plannedOnlyReserveCents,
    actualIncomeCents,
    actualExpenseCents,
    monthlySurplusCents: actualIncomeCents - actualExpenseCents,
    openFixedCostsCents,
    plannedReserveCents,
    plannedOnlyReserveCents,
    matchedReserveCents: reconciliation.matchedReserveCents,
    visibleAccounts,
    visibleEntries,
    visiblePlans,
    visibleLoans,
    visiblePets,
    reconciliation,
  });
}
