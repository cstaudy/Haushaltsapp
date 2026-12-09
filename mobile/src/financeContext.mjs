import { monthlyReserveCents, reconcileRecurringPlanActuals, summarizePetPlans, summarizeRecurringIncomes, summarizeRecurringPlans } from './phase4Planning.mjs';

function scopeOf(row) {
  return row?.finance_scope || row?.scope || row?.visibility || null;
}

export function belongsToFinanceScope(row, scope = 'private') {
  const value = scopeOf(row);
  if (scope === 'shared') return value === 'shared' || value === 'private_shared_funds';
  return value === 'private' || value === 'personal';
}

function visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey) {
  if (scope === 'private' && ownerUserKey && row?.owner_user_key && row.owner_user_key !== ownerUserKey && row.owner_user_key !== 'local-device') return false;
  const trustedLocal = typeof allowUnscopedLocal === 'function'
    ? allowUnscopedLocal(row) === true
    : allowUnscopedLocal === true && row?.source === 'local-device';
  return belongsToFinanceScope(row, scope) || (trustedLocal && scope === 'private' && scopeOf(row) === null);
}

function monthIndex(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month))) throw new Error('Ungültiger Finanzmonat');
  const [year, monthNumber] = String(month).split('-').map(Number);
  return year * 12 + monthNumber - 1;
}

export function recurringPlanDueInMonth(plan, month) {
  const interval = Number(plan?.intervalMonths || 1);
  if (![1, 3, 12].includes(interval)) throw new Error('Ungültiges Kostenintervall');
  const firstDueOn = plan?.firstDueOn || plan?.first_due_on;
  if (!firstDueOn) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(firstDueOn))) throw new Error('Ungültiger Fälligkeitsanker');
  const [year, monthNumber, day] = String(firstDueOn).split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  if (day < 1 || day > lastDay) throw new Error('Ungültiger Fälligkeitsanker');
  const delta = monthIndex(month) - monthIndex(String(firstDueOn).slice(0, 7));
  return delta >= 0 && delta % interval === 0;
}

export function recurringPlanHasDueAnchor(plan) {
  return Boolean(plan?.firstDueOn || plan?.first_due_on);
}

export function recurringPlanDueDateInMonth(plan, month) {
  if (!recurringPlanDueInMonth(plan, month)) return null;
  const [year, monthNumber] = String(month).split('-').map(Number);
  const day = Number(plan?.dayOfMonth || plan?.day_of_month || 1);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${year}-${String(monthNumber).padStart(2, '0')}-${String(Math.min(Math.max(day, 1), lastDay)).padStart(2, '0')}`;
}

export function buildFinanceSummary({ scope = 'private', month, accounts = [], entries = [], recurringPlans = [], recurringIncomes = [], loans = [], pets = [], allowUnscopedLocal = false, ownerUserKey = null } = {}) {
  const visibleAccounts = accounts.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const visibleEntries = entries.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const visiblePlans = recurringPlans.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const visibleRecurringIncomes = recurringIncomes.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const visibleLoans = loans.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const visiblePets = pets.filter(row => visibleInScope(row, scope, allowUnscopedLocal, ownerUserKey));
  const monthEntries = visibleEntries.filter(row => typeof row?.booked_on === 'string' && row.booked_on.slice(0, 7) === month);
  const plans = [
    ...visiblePlans.map(plan => ({ id: plan.id, name: plan.name, amountCents: plan.amount_cents ?? plan.amountCents, intervalMonths: plan.interval_months ?? plan.intervalMonths ?? 1, annualExtraCents: plan.annual_extra_cents ?? plan.annualExtraCents ?? 0, dayOfMonth: plan.day_of_month ?? plan.dayOfMonth ?? 1, firstDueOn: plan.first_due_on ?? plan.firstDueOn ?? null })),
    ...visibleLoans.map(loan => ({ id: `loan-${loan.id}`, name: loan.name, amountCents: loan.monthly_payment_cents ?? loan.monthlyPaymentCents, intervalMonths: 1, annualExtraCents: 0, dayOfMonth: loan.day_of_month ?? loan.dayOfMonth ?? 1, firstDueOn: loan.first_due_on ?? loan.firstDueOn ?? null })),
  ];
  const actualIncomeCents = monthEntries.filter(row => row.kind === 'income').reduce((sum, row) => sum + Number(row.amount_cents || 0), 0);
  const actualExpenseCents = monthEntries.filter(row => row.kind === 'expense').reduce((sum, row) => sum + Number(row.amount_cents || 0), 0);
  const duePlans = plans.filter(plan => recurringPlanDueInMonth(plan, month));
  const reconciliation = reconcileRecurringPlanActuals({ plans: duePlans, entries: monthEntries, month });
  const matched = new Set(reconciliation.matched.map(row => String(row.planId)));
  const openFixedCostsCents = duePlans.filter(plan => !matched.has(String(plan.id))).reduce((sum, plan) => sum + Number(plan.amountCents || 0), 0);
  const recurringSummary = summarizeRecurringPlans(plans);
  const incomePlans = visibleRecurringIncomes.map(income => ({ id: income.id, name: income.name, amountCents: income.amount_cents ?? income.amountCents, intervalMonths: income.interval_months ?? income.intervalMonths ?? 1, annualExtraCents: income.annual_extra_cents ?? income.annualExtraCents ?? 0, dayOfMonth: income.day_of_month ?? income.dayOfMonth ?? 1, firstDueOn: income.first_due_on ?? income.firstDueOn ?? null }));
  const recurringIncomeSummary = summarizeRecurringIncomes(incomePlans);
  const dueIncomePlans = incomePlans.filter(plan => recurringPlanDueInMonth(plan, month));
  const petSummary = summarizePetPlans(visiblePets.map(pet => ({ name: pet.name, monthlyCents: pet.monthly_cents ?? pet.monthlyCents ?? 0, quarterlyCents: pet.quarterly_cents ?? pet.quarterlyCents ?? 0, yearlyCents: pet.yearly_cents ?? pet.yearlyCents ?? 0, annualExtraCents: pet.annual_extra_cents ?? pet.annualExtraCents ?? 0 })));
  const plannedReserveCents = recurringSummary.monthlyReserveCents + petSummary.monthlyReserveCents;
  const duePlanReserveCents = duePlans.reduce((sum, plan) => sum + monthlyReserveCents(Number(plan.amountCents || 0), Number(plan.intervalMonths || 1), Number(plan.annualExtraCents || 0)), 0);
  // Due-plan reserve is removed once for the whole due plan. Whether that plan
  // is already paid only changes openFixedCostsCents; subtracting the matched
  // reserve here would incorrectly consume reserves for future plans.
  const plannedOnlyReserveCents = Math.max(0, plannedReserveCents - duePlanReserveCents);
  const reservedMoneyCents = openFixedCostsCents + plannedOnlyReserveCents;
  const currentAccountBalanceCents = visibleAccounts.reduce((sum, row) => sum + Number(row.balance_cents ?? row.balanceCents ?? 0), 0);
  return Object.freeze({
    scope,
    currentAccountBalanceCents,
    availableAccountCents: currentAccountBalanceCents - openFixedCostsCents,
    availableAfterReservesCents: currentAccountBalanceCents - reservedMoneyCents,
    actualIncomeCents,
    actualExpenseCents,
    monthlySurplusCents: actualIncomeCents - actualExpenseCents,
    projectedMonthlySurplusCents: actualIncomeCents - actualExpenseCents - reservedMoneyCents,
    plannedIncomeCents: recurringIncomeSummary.monthlyExpectedCents,
    duePlannedIncomeCents: dueIncomePlans.reduce((sum, plan) => sum + Number(plan.amountCents || 0), 0),
    projectedWithPlannedIncomeCents: actualIncomeCents + recurringIncomeSummary.monthlyExpectedCents - actualExpenseCents - reservedMoneyCents,
    openFixedCostsCents,
    plannedReserveCents,
    duePlanReserveCents,
    plannedOnlyReserveCents,
    reservedMoneyCents,
    duePayments: duePlans.map(plan => Object.freeze({ id: plan.id, name: plan.name, amountCents: plan.amountCents, dueOn: recurringPlanDueDateInMonth(plan, month), paid: matched.has(String(plan.id)) })),
    missingDueDates: plans.filter(plan => !recurringPlanHasDueAnchor(plan)).map(plan => Object.freeze({ id: plan.id, name: plan.name })),
    matchedReserveCents: reconciliation.matchedReserveCents,
    visibleAccounts,
    visibleEntries,
    visiblePlans,
    visibleRecurringIncomes,
    recurringIncomeSummary,
    plannedIncomePlans: dueIncomePlans.map(plan => Object.freeze({ id: plan.id, name: plan.name, amountCents: plan.amountCents, dueOn: recurringPlanDueDateInMonth(plan, month) })),
    visibleLoans,
    visiblePets,
    reconciliation,
  });
}
