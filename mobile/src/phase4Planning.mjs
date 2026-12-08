// Reine, centgenaue Planungsregeln für die mobile Haushaltsapp.
// Dieses Modul schreibt keine Daten und ist deshalb auch für Browser-/Backend-
// Vertragspruefungen wiederverwendbar.

const INTERVALS = new Set([1, 3, 12]);
const MODES = new Set(['equal', 'percentage', 'amounts']);

function integer(value, label, { min = 0 } = {}) {
  if (!Number.isSafeInteger(value) || value < min) throw new Error(`${label} ungueltig`);
  return value;
}
function text(value, label, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`${label} ungueltig`);
  return value.trim();
}

function ceilDivide(value, divisor) {
  return Math.floor((value + divisor - 1) / divisor);
}

function validateInterval(intervalMonths) {
  if (!INTERVALS.has(intervalMonths)) throw new Error('Intervall muss monatlich, vierteljährlich oder jährlich sein');
  return intervalMonths;
}

export const RECURRENCE_INTERVALS = Object.freeze([
  Object.freeze({ months: 1, label: 'Monatlich' }),
  Object.freeze({ months: 3, label: 'Vierteljährlich' }),
  Object.freeze({ months: 12, label: 'Jährlich' }),
]);

/**
 * Returns the monthly reserve for a recurring amount. Annual extras are
 * one-off yearly costs (for example an annual inspection) and are included
 * in the reserve without creating a booking.
 */
export function monthlyReserveCents(amountCents, intervalMonths = 1, annualExtraCents = 0) {
  integer(amountCents, 'Betrag', { min: 1 });
  validateInterval(intervalMonths);
  integer(annualExtraCents, 'Jährlicher Zusatzbetrag');
  const annualRecurring = amountCents * (12 / intervalMonths);
  if (!Number.isSafeInteger(annualRecurring + annualExtraCents)) throw new Error('Jahresbetrag zu gross');
  return ceilDivide(annualRecurring + annualExtraCents, 12);
}

export function normalizeRecurringPlan({ name, amountCents, intervalMonths = 1, annualExtraCents = 0, categoryId = null, dayOfMonth = 1 } = {}) {
  const normalizedName = text(name, 'Name');
  integer(amountCents, 'Betrag', { min: 1 });
  validateInterval(intervalMonths);
  integer(annualExtraCents, 'Jährlicher Zusatzbetrag');
  integer(dayOfMonth, 'Tag', { min: 1 });
  if (dayOfMonth > 31) throw new Error('Tag muss zwischen 1 und 31 liegen');
  if (categoryId !== null) integer(categoryId, 'Kategorie', { min: 1 });
  return Object.freeze({
    name: normalizedName,
    amountCents,
    intervalMonths,
    annualExtraCents,
    categoryId,
    dayOfMonth,
    annualCents: amountCents * (12 / intervalMonths) + annualExtraCents,
    monthlyReserveCents: monthlyReserveCents(amountCents, intervalMonths, annualExtraCents),
  });
}

export function summarizeRecurringPlans(plans = []) {
  if (!Array.isArray(plans)) throw new Error('Kostenplan muss eine Liste sein');
  const normalized = plans.map(plan => normalizeRecurringPlan(plan));
  return Object.freeze({
    plans: Object.freeze(normalized),
    annualCents: normalized.reduce((sum, plan) => sum + plan.annualCents, 0),
    monthlyReserveCents: normalized.reduce((sum, plan) => sum + plan.monthlyReserveCents, 0),
    byInterval: Object.freeze(Object.fromEntries([1, 3, 12].map(interval => [interval, Object.freeze({
      count: normalized.filter(plan => plan.intervalMonths === interval).length,
      annualCents: normalized.filter(plan => plan.intervalMonths === interval).reduce((sum, plan) => sum + plan.annualCents, 0),
    })]))),
  });
}

/**
 * Recurring income is a forecast only. It never creates a booking and is kept
 * separate from the actual monthly income used by the account summary.
 */
export function monthlyExpectedIncomeCents(amountCents, intervalMonths = 1, annualExtraCents = 0) {
  integer(amountCents, 'Betrag', { min: 1 });
  validateInterval(intervalMonths);
  integer(annualExtraCents, 'JÃ¤hrlicher Zusatzbetrag');
  const annualRecurring = amountCents * (12 / intervalMonths);
  if (!Number.isSafeInteger(annualRecurring + annualExtraCents)) throw new Error('Jahresbetrag zu gross');
  return ceilDivide(annualRecurring + annualExtraCents, 12);
}

export function normalizeRecurringIncome({ name, amountCents, intervalMonths = 1, annualExtraCents = 0, dayOfMonth = 1 } = {}) {
  const normalizedName = text(name, 'Name');
  integer(amountCents, 'Betrag', { min: 1 });
  validateInterval(intervalMonths);
  integer(annualExtraCents, 'JÃ¤hrlicher Zusatzbetrag');
  integer(dayOfMonth, 'Tag', { min: 1 });
  if (dayOfMonth > 31) throw new Error('Tag muss zwischen 1 und 31 liegen');
  const annualCents = amountCents * (12 / intervalMonths) + annualExtraCents;
  if (!Number.isSafeInteger(annualCents)) throw new Error('Jahresbetrag zu gross');
  return Object.freeze({ name: normalizedName, amountCents, intervalMonths, annualExtraCents, dayOfMonth, annualCents, monthlyExpectedCents: monthlyExpectedIncomeCents(amountCents, intervalMonths, annualExtraCents) });
}

export function summarizeRecurringIncomes(incomes = []) {
  if (!Array.isArray(incomes)) throw new Error('Einnahmenplan muss eine Liste sein');
  const normalized = incomes.map(income => normalizeRecurringIncome(income));
  return Object.freeze({
    plans: Object.freeze(normalized),
    annualCents: normalized.reduce((sum, plan) => sum + plan.annualCents, 0),
    monthlyExpectedCents: normalized.reduce((sum, plan) => sum + plan.monthlyExpectedCents, 0),
    byInterval: Object.freeze(Object.fromEntries([1, 3, 12].map(interval => [interval, Object.freeze({
      count: normalized.filter(plan => plan.intervalMonths === interval).length,
      annualCents: normalized.filter(plan => plan.intervalMonths === interval).reduce((sum, plan) => sum + plan.annualCents, 0),
    })]))),
  });
}

function objectShares(shares, memberIds, label) {
  if (!shares || typeof shares !== 'object' || Array.isArray(shares)) throw new Error(`${label} fehlen`);
  const keys = Object.keys(shares);
  if (keys.length !== memberIds.length || keys.some(id => !memberIds.includes(id))) throw new Error(`${label} muessen alle Mitglieder genau einmal enthalten`);
  return keys;
}

function allocateByWeights(totalCents, memberIds, weights) {
  const weightTotal = weights.reduce((sum, value) => sum + value, 0);
  if (!Number.isSafeInteger(weightTotal) || weightTotal <= 0) throw new Error('Aufteilung ungueltig');
  const raw = memberIds.map((id, index) => {
    const numerator = totalCents * weights[index];
    const base = Math.floor(numerator / weightTotal);
    return { id, base, remainder: numerator - base * weightTotal };
  });
  let remaining = totalCents - raw.reduce((sum, item) => sum + item.base, 0);
  raw.sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id));
  for (let index = 0; index < raw.length && remaining > 0; index += 1, remaining -= 1) raw[index].base += 1;
  return Object.fromEntries(raw.map(item => [item.id, item.base]));
}

/**
 * Calculates who owes whom for a shared expense. Positive net values receive
 * money, negative values pay money. No payment is executed by this function.
 */
export function calculateSettlement({ amountCents, payerId, memberIds, mode = 'equal', shares = null } = {}) {
  integer(amountCents, 'Ausgabenbetrag', { min: 1 });
  if (!Array.isArray(memberIds) || memberIds.length < 2 || memberIds.some(id => typeof id !== 'string' || !id.trim())) throw new Error('Mindestens zwei Mitglieder erforderlich');
  const ids = [...new Set(memberIds.map(id => id.trim()))].sort((a, b) => a.localeCompare(b));
  if (ids.length !== memberIds.length || !ids.includes(payerId)) throw new Error('Zahlende Person ist ungueltig');
  if (!MODES.has(mode)) throw new Error('Aufteilungsart ungueltig');
  let owed;
  if (mode === 'equal') owed = allocateByWeights(amountCents, ids, ids.map(() => 1));
  if (mode === 'percentage') {
    const keys = objectShares(shares, ids, 'Prozentanteile');
    const percentages = keys.map(id => shares[id]);
    if (percentages.some(value => !Number.isSafeInteger(value) || value < 0) || percentages.reduce((sum, value) => sum + value, 0) !== 100) throw new Error('Prozentanteile muessen zusammen 100 ergeben');
    owed = allocateByWeights(amountCents, ids, ids.map(id => shares[id]));
  }
  if (mode === 'amounts') {
    const keys = objectShares(shares, ids, 'Individuelle Beträge');
    if (keys.some(id => !Number.isSafeInteger(shares[id]) || shares[id] < 0) || keys.reduce((sum, id) => sum + shares[id], 0) !== amountCents) throw new Error('Individuelle Beträge müssen die Ausgabe ergeben');
    owed = Object.fromEntries(ids.map(id => [id, shares[id]]));
  }
  const paid = Object.fromEntries(ids.map(id => [id, id === payerId ? amountCents : 0]));
  const net = Object.fromEntries(ids.map(id => [id, paid[id] - owed[id]]));
  const creditors = ids.filter(id => net[id] > 0).map(id => ({ id, cents: net[id] }));
  const debtors = ids.filter(id => net[id] < 0).map(id => ({ id, cents: -net[id] }));
  const transfers = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const cents = Math.min(creditors[creditorIndex].cents, debtors[debtorIndex].cents);
    transfers.push(Object.freeze({ from: debtors[debtorIndex].id, to: creditors[creditorIndex].id, cents }));
    creditors[creditorIndex].cents -= cents;
    debtors[debtorIndex].cents -= cents;
    if (creditors[creditorIndex].cents === 0) creditorIndex += 1;
    if (debtors[debtorIndex].cents === 0) debtorIndex += 1;
  }
  return Object.freeze({ amountCents, payerId, mode, owed: Object.freeze(owed), paid: Object.freeze(paid), net: Object.freeze(net), transfers: Object.freeze(transfers) });
}

export function summarizePetPlans(pets = []) {
  if (!Array.isArray(pets)) throw new Error('Haustierplaene muessen eine Liste sein');
  const normalized = pets.map(pet => {
    const name = text(pet.name, 'Haustiername', 80);
    const monthlyCents = integer(pet.monthlyCents || 0, 'Monatliche Tierkosten');
    const quarterlyCents = integer(pet.quarterlyCents || 0, 'Vierteljährliche Tierkosten');
    const yearlyCents = integer(pet.yearlyCents || 0, 'Jährliche Tierkosten');
    const annualExtraCents = integer(pet.annualExtraCents || 0, 'Jährlicher Zusatzbetrag');
    const annualCents = monthlyCents * 12 + quarterlyCents * 4 + yearlyCents + annualExtraCents;
    return Object.freeze({ name, monthlyCents, quarterlyCents, yearlyCents, annualExtraCents, annualCents, monthlyReserveCents: ceilDivide(annualCents, 12) });
  });
  return Object.freeze({ pets: Object.freeze(normalized), annualCents: normalized.reduce((sum, pet) => sum + pet.annualCents, 0), monthlyReserveCents: normalized.reduce((sum, pet) => sum + pet.monthlyReserveCents, 0) });
}

export function forecastScenario({ startingBalanceCents, monthlyIncomeCents, monthlyExpenseCents, monthlyReserveCents = 0, months = 12, annualGrowthBps = 0 } = {}) {
  integer(startingBalanceCents, 'Startsaldo');
  integer(monthlyIncomeCents, 'Monatliche Einnahmen');
  integer(monthlyExpenseCents, 'Monatliche Ausgaben');
  integer(monthlyReserveCents, 'Monatliche Rücklagen');
  integer(months, 'Monate', { min: 1 });
  integer(annualGrowthBps, 'Jährliche Veränderung', { min: -10000 });
  if (months > 600 || annualGrowthBps > 100000 || !Number.isSafeInteger(startingBalanceCents + monthlyIncomeCents - monthlyExpenseCents - monthlyReserveCents)) throw new Error('Szenario ungueltig');
  let balance = startingBalanceCents;
  const rows = [];
  for (let month = 1; month <= months; month += 1) {
    const beforeGrowth = balance + monthlyIncomeCents - monthlyExpenseCents - monthlyReserveCents;
    balance = Math.round(beforeGrowth * (10000 + annualGrowthBps / 12) / 10000);
    if (!Number.isSafeInteger(balance)) throw new Error('Szenario ungueltig');
    const previousBalance = rows.length ? rows[rows.length - 1].balanceCents : startingBalanceCents;
    rows.push(Object.freeze({ month, balanceCents: balance, deltaCents: balance - previousBalance }));
  }
  return Object.freeze({ startingBalanceCents, endingBalanceCents: balance, months, rows: Object.freeze(rows) });
}

export function forecastLoanRepayment({ remainingCents, monthlyPaymentCents, annualInterestPercent = 0, termMonths = null } = {}) {
  integer(remainingCents, 'Restschuld');
  integer(monthlyPaymentCents, 'Monatliche Rate', { min: 1 });
  if (!Number.isFinite(annualInterestPercent) || annualInterestPercent < 0 || annualInterestPercent > 100) throw new Error('Jahreszinssatz ungültig');
  if (termMonths !== null && (!Number.isInteger(termMonths) || termMonths < 1 || termMonths > 600)) throw new Error('Laufzeit muss 1 bis 600 Monate betragen');
  if (remainingCents === 0) return Object.freeze({ startingBalanceCents: 0, remainingCents: 0, months: 0, fullyRepaid: true, totalInterestCents: 0, totalPaymentCents: 0, rows: Object.freeze([]) });
  const rows = [];
  let balance = remainingCents;
  let totalInterestCents = 0;
  let totalPaymentCents = 0;
  const maxMonths = termMonths ?? 600;
  for (let month = 1; month <= maxMonths && balance > 0; month += 1) {
    const interestCents = Math.round(balance * annualInterestPercent / 1200);
    if (!Number.isSafeInteger(interestCents)) throw new Error('Kreditbetrag zu gross');
    const principalCents = Math.min(balance, monthlyPaymentCents - interestCents);
    if (principalCents <= 0) throw new Error('Rate deckt die monatlichen Zinsen nicht');
    const paymentCents = interestCents + principalCents;
    balance -= principalCents;
    totalInterestCents += interestCents;
    totalPaymentCents += paymentCents;
    if (!Number.isSafeInteger(balance) || !Number.isSafeInteger(totalInterestCents) || !Number.isSafeInteger(totalPaymentCents)) throw new Error('Kreditbetrag zu gross');
    rows.push(Object.freeze({ month, paymentCents, interestCents, principalCents, remainingCents: balance }));
  }
  return Object.freeze({ startingBalanceCents: remainingCents, remainingCents: balance, months: rows.length, fullyRepaid: balance === 0, totalInterestCents, totalPaymentCents, rows: Object.freeze(rows) });
}

export function summarizeMonthlyTrends(entries = []) {
  if (!Array.isArray(entries)) throw new Error('Buchungen muessen eine Liste sein');
  const grouped = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.booked_on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.booked_on) || !['income', 'expense'].includes(entry.kind) || !Number.isSafeInteger(entry.amount_cents) || entry.amount_cents < 0) throw new Error('Buchung für Trend ungültig');
    const key = entry.booked_on.slice(0, 7);
    const row = grouped.get(key) || { month: key, incomeCents: 0, expenseCents: 0, entries: 0 };
    row[entry.kind === 'income' ? 'incomeCents' : 'expenseCents'] += entry.amount_cents;
    row.entries += 1;
    grouped.set(key, row);
  }
  const rows = [...grouped.values()].sort((a, b) => a.month.localeCompare(b.month)).map((row, index, all) => Object.freeze({ ...row, netCents: row.incomeCents - row.expenseCents, changeCents: index ? (row.expenseCents - all[index - 1].expenseCents) : null }));
  return Object.freeze(rows);
}

/**
 * Keeps booked actuals and future-only planning commitments separate. The
 * caller must pass only commitments that are not already represented in the
 * actual expense total; this makes accidental double counting explicit.
 */
export function summarizePlanActual({ actualIncomeCents = 0, actualExpenseCents = 0, plannedOnlyCents = 0 } = {}) {
  integer(actualIncomeCents, 'Ist-Einnahmen');
  integer(actualExpenseCents, 'Ist-Ausgaben');
  integer(plannedOnlyCents, 'Noch nicht gebuchte Planwerte');
  const availableCents = actualIncomeCents - actualExpenseCents - plannedOnlyCents;
  return Object.freeze({ actualIncomeCents, actualExpenseCents, plannedOnlyCents, availableCents, hasShortfall: availableCents < 0 });
}

function planKey(value) {
  return value === undefined || value === null ? null : String(value);
}

function comparableText(value) {
  return typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de-DE') : '';
}

/**
 * Reconciles booked expenses with recurring plans without mutating either
 * collection. Only an explicit plan id or an exact name/amount/month match is
 * accepted automatically. Same-amount entries with a different description
 * remain visible as possible duplicates and therefore cannot reduce the
 * planned amount silently.
 */
export function reconcileRecurringPlanActuals({ plans = [], entries = [], month = new Date().toISOString().slice(0, 7) } = {}) {
  if (!Array.isArray(plans) || !Array.isArray(entries)) throw new Error('Kostenplaene und Buchungen muessen Listen sein');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Monat für Kostenabgleich ungültig');
  const normalizedPlans = plans.map((plan, index) => ({
    id: planKey(plan?.id ?? plan?.recurringPlanId) || `plan-${index + 1}`,
    ...normalizeRecurringPlan(plan),
  }));
  const currentExpenses = entries.filter(entry => {
    if (!entry || entry.kind !== 'expense' || entry.booked_on?.slice(0, 7) !== month) return false;
    if (typeof entry.booked_on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.booked_on)) throw new Error('Buchungsdatum für Kostenabgleich ungültig');
    integer(entry.amount_cents, 'Buchungsbetrag', { min: 0 });
    return true;
  });
  const unused = new Set(currentExpenses.map((_, index) => index));
  const matched = [];
  const possibleDuplicates = [];
  const exactPlanId = entry => planKey(entry?.recurringPlanId ?? entry?.recurring_plan_id ?? entry?.fixedId ?? entry?.fixed_id);

  for (const plan of normalizedPlans) {
    const explicitIndex = currentExpenses.findIndex((entry, index) => unused.has(index) && exactPlanId(entry) === plan.id && entry.amount_cents === plan.amountCents);
    const name = comparableText(plan.name);
    const namedIndex = currentExpenses.findIndex((entry, index) => unused.has(index) && comparableText(entry.description ?? entry.merchant) === name && entry.amount_cents === plan.amountCents);
    const matchIndex = explicitIndex >= 0 ? explicitIndex : namedIndex;
    if (matchIndex >= 0) {
      const entry = currentExpenses[matchIndex];
      unused.delete(matchIndex);
      matched.push(Object.freeze({
        planId: plan.id,
        entryId: entry.id ?? null,
        method: explicitIndex >= 0 ? 'explicit-plan-id' : 'exact-name-and-amount',
        actualCents: entry.amount_cents,
        reservedCents: Math.min(plan.monthlyReserveCents, entry.amount_cents),
      }));
      continue;
    }
    const sameAmount = currentExpenses.filter((entry, index) => unused.has(index) && entry.amount_cents === plan.amountCents);
    const sameName = currentExpenses.filter((entry, index) => unused.has(index) && comparableText(entry.description ?? entry.merchant) === name);
    if (sameAmount.length || sameName.length) possibleDuplicates.push(Object.freeze({
      planId: plan.id,
      entryIds: Object.freeze([...new Set([...sameAmount, ...sameName].map(entry => entry.id ?? null))]),
      reason: sameName.length ? 'name-matches-but-amount-differs' : 'amount-matches-but-plan-not-confirmed',
    }));
  }

  const matchedReserveCents = matched.reduce((sum, item) => sum + item.reservedCents, 0);
  const monthlyPlanCents = normalizedPlans.reduce((sum, plan) => sum + plan.monthlyReserveCents, 0);
  return Object.freeze({
    month,
    monthlyPlanCents,
    matchedReserveCents,
    plannedOnlyCents: monthlyPlanCents - matchedReserveCents,
    matched: Object.freeze(matched),
    possibleDuplicates: Object.freeze(possibleDuplicates),
  });
}
