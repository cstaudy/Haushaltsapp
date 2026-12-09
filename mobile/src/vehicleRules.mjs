const TYPES = new Set(['car', 'motorcycle', 'bicycle', 'public_transport', 'other']);

function integer(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} ungueltig`);
  return value;
}

function text(value, label, max = 80) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`${label} ungueltig`);
  return value.trim();
}

export const VEHICLE_TYPES = Object.freeze([
  Object.freeze({ id: 'car', label: 'Auto' }),
  Object.freeze({ id: 'motorcycle', label: 'Motorrad' }),
  Object.freeze({ id: 'bicycle', label: 'Fahrrad' }),
  Object.freeze({ id: 'public_transport', label: 'Öffentliche Verkehrsmittel' }),
  Object.freeze({ id: 'other', label: 'Sonstiges' }),
]);

export function normalizeVehiclePlan({ name, vehicleType = 'car', monthlyFuelCents = 0, annualInsuranceCents = 0, annualTaxCents = 0, annualMaintenanceCents = 0 } = {}) {
  const normalizedName = text(name, 'Fahrzeugname');
  if (!TYPES.has(vehicleType)) throw new Error('Fahrzeugart ungueltig');
  const amounts = { monthlyFuelCents, annualInsuranceCents, annualTaxCents, annualMaintenanceCents };
  for (const [label, value] of Object.entries(amounts)) integer(value, label);
  const annualCents = monthlyFuelCents * 12 + annualInsuranceCents + annualTaxCents + annualMaintenanceCents;
  if (!Number.isSafeInteger(annualCents) || annualCents <= 0) throw new Error('Fahrzeugkosten muessen groesser als null sein');
  return Object.freeze({ name: normalizedName, vehicleType, ...amounts, annualCents, monthlyReserveCents: Math.floor((annualCents + 11) / 12) });
}

export function summarizeVehiclePlans(plans = []) {
  if (!Array.isArray(plans)) throw new Error('Fahrzeugplaene muessen eine Liste sein');
  const normalized = plans.map(normalizeVehiclePlan);
  return Object.freeze({
    vehicles: Object.freeze(normalized),
    annualCents: normalized.reduce((sum, vehicle) => sum + vehicle.annualCents, 0),
    monthlyReserveCents: normalized.reduce((sum, vehicle) => sum + vehicle.monthlyReserveCents, 0),
  });
}
