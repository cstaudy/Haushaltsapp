export const CLOUD_SNAPSHOT_FORMAT = 'haushaltsapp-cloud-backup-v1';
export const CLOUD_SNAPSHOT_VERSION = 1;
export const CLOUD_SNAPSHOT_ARRAY_FIELDS = Object.freeze([
  'finance', 'accounts', 'bookings', 'categories', 'savingsGoals', 'budgets',
  'recurringBookings', 'households', 'receipts', 'documents', 'outbox', 'conflicts'
]);

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validateCloudSnapshot(snapshot) {
  if (!isObject(snapshot) || snapshot.format !== CLOUD_SNAPSHOT_FORMAT || snapshot.version !== CLOUD_SNAPSHOT_VERSION || typeof snapshot.exportedAt !== 'string' || !Number.isFinite(Date.parse(snapshot.exportedAt))) throw new Error('Ungültiges Cloud-Backupformat');
  for (const field of CLOUD_SNAPSHOT_ARRAY_FIELDS) if (!Array.isArray(snapshot[field])) throw new Error(`Cloud-Backupfeld fehlt: ${field}`);
  if (!isObject(snapshot.settings)) throw new Error('Ungültige App-Einstellungen');
  return true;
}

export function createCloudSnapshot(parts = {}) {
  const snapshot = { format: CLOUD_SNAPSHOT_FORMAT, version: CLOUD_SNAPSHOT_VERSION, exportedAt: parts.exportedAt || new Date().toISOString() };
  for (const field of CLOUD_SNAPSHOT_ARRAY_FIELDS) snapshot[field] = Object.prototype.hasOwnProperty.call(parts, field) ? parts[field] : [];
  snapshot.settings = Object.prototype.hasOwnProperty.call(parts, 'settings') ? parts.settings : {};
  validateCloudSnapshot(snapshot);
  return snapshot;
}
