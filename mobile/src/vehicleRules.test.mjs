import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVehiclePlan, summarizeVehiclePlans } from './vehicleRules.mjs';

test('vehicle planning normalizes annual costs into a monthly reserve', () => {
  const vehicle = normalizeVehiclePlan({ name: 'Synthetik-Auto', monthlyFuelCents: 10000, annualInsuranceCents: 60000, annualTaxCents: 12000, annualMaintenanceCents: 50000 });
  assert.equal(vehicle.annualCents, 242000);
  assert.equal(vehicle.monthlyReserveCents, 20167);
  assert.equal(summarizeVehiclePlans([vehicle]).monthlyReserveCents, 20167);
});

test('vehicle planning rejects empty plans and unknown types', () => {
  assert.throws(() => normalizeVehiclePlan({ name: 'Synthetik', vehicleType: 'spaceship', monthlyFuelCents: 1 }), /Fahrzeugart/);
  assert.throws(() => normalizeVehiclePlan({ name: 'Synthetik' }), /kosten/i);
  assert.throws(() => normalizeVehiclePlan({ name: '' }), /Fahrzeugname/);
});
