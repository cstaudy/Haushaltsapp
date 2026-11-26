'use strict';

const FORMAT = 'haushaltsapp-cloud-backup-v1';
const VERSION = 1;
const REQUIRED = Object.freeze([
  'finance', 'accounts', 'bookings', 'categories', 'savingsGoals',
  'budgets', 'recurringBookings', 'households', 'receipts', 'documents', 'settings', 'outbox', 'conflicts'
]);
const ARRAY_FIELDS = Object.freeze(REQUIRED.filter(name => name !== 'settings'));

function fail(message) { throw Object.assign(new Error(message), { status: 400 }); }
function plain(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function arrays(value, name) { if (!Array.isArray(value)) fail(`Cloud-Backupfeld ${name} fehlt`); }

function validateSnapshot(snapshot) {
  if (!plain(snapshot) || snapshot.format !== FORMAT || snapshot.version !== VERSION) fail('Ungültiges Cloud-Backupformat');
  if (typeof snapshot.exportedAt !== 'string' || !Number.isFinite(Date.parse(snapshot.exportedAt))) fail('Ungültiges Exportdatum');
  for (const name of ARRAY_FIELDS) arrays(snapshot[name], name);
  if (!plain(snapshot.settings)) fail('Ungültige App-Einstellungen');
  return true;
}

function createSnapshot(parts = {}) {
  const snapshot = { format: FORMAT, version: VERSION, exportedAt: parts.exportedAt || new Date().toISOString() };
  for (const name of REQUIRED) {
    snapshot[name] = Object.prototype.hasOwnProperty.call(parts, name)
      ? parts[name]
      : (name === 'settings' ? {} : []);
  }
  validateSnapshot(snapshot);
  return snapshot;
}

module.exports = Object.freeze({ FORMAT, VERSION, REQUIRED, ARRAY_FIELDS, validateSnapshot, createSnapshot });
