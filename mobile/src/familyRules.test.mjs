import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFamilyPlan, summarizeFamilyPlans } from './familyRules.mjs';

test('family planning combines monthly and annual costs into a reserve', () => {
  const member = normalizeFamilyPlan({ name: 'Synthetische Person', memberType: 'child', monthlyFoodCents: 15000, monthlyCareCents: 5000, annualEducationCents: 24000, annualHealthCents: 12000, annualActivitiesCents: 18000 });
  assert.equal(member.annualCents, 294000);
  assert.equal(member.monthlyReserveCents, 24500);
  assert.equal(summarizeFamilyPlans([member]).monthlyReserveCents, 24500);
});

test('family planning rejects invalid groups and empty cost plans', () => {
  assert.throws(() => normalizeFamilyPlan({ name: 'Synthetik', memberType: 'unknown', monthlyFoodCents: 1 }), /Personengruppe/);
  assert.throws(() => normalizeFamilyPlan({ name: 'Synthetik' }), /kosten/i);
  assert.throws(() => normalizeFamilyPlan({ name: '' }), /Familienbezeichnung/);
});
