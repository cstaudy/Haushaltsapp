const TYPES = new Set(['child', 'adult', 'other']);

function integer(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} ungueltig`);
  return value;
}

function text(value, label, max = 80) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`${label} ungueltig`);
  return value.trim();
}

export const FAMILY_MEMBER_TYPES = Object.freeze([
  Object.freeze({ id: 'child', label: 'Kind' }),
  Object.freeze({ id: 'adult', label: 'Erwachsene Person' }),
  Object.freeze({ id: 'other', label: 'Sonstige Person' }),
]);

export function normalizeFamilyPlan({ name, memberType = 'child', monthlyFoodCents = 0, monthlyCareCents = 0, annualEducationCents = 0, annualHealthCents = 0, annualActivitiesCents = 0 } = {}) {
  const normalizedName = text(name, 'Familienbezeichnung');
  if (!TYPES.has(memberType)) throw new Error('Personengruppe ungueltig');
  const amounts = { monthlyFoodCents, monthlyCareCents, annualEducationCents, annualHealthCents, annualActivitiesCents };
  for (const [label, value] of Object.entries(amounts)) integer(value, label);
  const annualCents = (monthlyFoodCents + monthlyCareCents) * 12 + annualEducationCents + annualHealthCents + annualActivitiesCents;
  if (!Number.isSafeInteger(annualCents) || annualCents <= 0) throw new Error('Familienkosten muessen groesser als null sein');
  return Object.freeze({ name: normalizedName, memberType, ...amounts, annualCents, monthlyReserveCents: Math.floor((annualCents + 11) / 12) });
}

export function summarizeFamilyPlans(plans = []) {
  if (!Array.isArray(plans)) throw new Error('Familienplaene muessen eine Liste sein');
  const normalized = plans.map(normalizeFamilyPlan);
  return Object.freeze({
    members: Object.freeze(normalized),
    annualCents: normalized.reduce((sum, member) => sum + member.annualCents, 0),
    monthlyReserveCents: normalized.reduce((sum, member) => sum + member.monthlyReserveCents, 0),
  });
}
