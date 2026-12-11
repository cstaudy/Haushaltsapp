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
  if (Object.hasOwn(snapshot, 'pendingSync')) {
    const queue = snapshot.pendingSync;
    if (!isObject(queue) || queue.version !== 1 || typeof queue.owner !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(queue.owner) || !Array.isArray(queue.entries) || !Array.isArray(queue.conflicts) || queue.entries.length > 10000 || queue.conflicts.length > 10000) throw new Error('Ungültige ausstehende Synchronisierungsaufträge im Backup');
    const kinds = new Set(['personal', 'personal_update', 'personal_delete', 'household', 'household_update', 'household_delete']);
    const ids = new Set();
    const hasCredentialKey = value => isObject(value) ? Object.entries(value).some(([key, child]) => /(?:token|password|secret|credential|authorization|cookie)/i.test(key) || hasCredentialKey(child)) : Array.isArray(value) ? value.some(hasCredentialKey) : false;
    for (const entry of queue.entries) {
      if (!isObject(entry) || Object.keys(entry).some(key => !['id', 'kind', 'householdId', 'createdAt', 'payload'].includes(key)) || typeof entry.id !== 'string' || !/^[A-Za-z0-9_-]{16,100}$/.test(entry.id) || !kinds.has(entry.kind) || !(entry.householdId === null || typeof entry.householdId === 'string') || typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt)) || !isObject(entry.payload) || ids.has(entry.id) || hasCredentialKey(entry.payload)) throw new Error('Ungültiger oder nicht geheimnisfreier Offline-Auftrag im Backup');
      ids.add(entry.id);
    }
    const conflicted = new Set();
    for (const conflict of queue.conflicts) {
      if (!isObject(conflict) || Object.keys(conflict).some(key => !['request_id', 'kind'].includes(key)) || typeof conflict.request_id !== 'string' || !kinds.has(conflict.kind) || conflicted.has(conflict.request_id)) throw new Error('Ungültiger Offline-Konflikt im Backup');
      const entry = queue.entries.find(item => item.id === conflict.request_id);
      if (!entry || entry.kind !== conflict.kind) throw new Error('Offline-Konflikt gehört zu keinem Auftrag');
      conflicted.add(conflict.request_id);
    }
  }
  return true;
}

export function createCloudSnapshot(parts = {}) {
  const snapshot = { format: CLOUD_SNAPSHOT_FORMAT, version: CLOUD_SNAPSHOT_VERSION, exportedAt: parts.exportedAt || new Date().toISOString() };
  for (const field of CLOUD_SNAPSHOT_ARRAY_FIELDS) snapshot[field] = Object.prototype.hasOwnProperty.call(parts, field) ? parts[field] : [];
  snapshot.settings = Object.prototype.hasOwnProperty.call(parts, 'settings') ? parts.settings : {};
  if (Object.prototype.hasOwnProperty.call(parts, 'pendingSync')) snapshot.pendingSync = parts.pendingSync;
  validateCloudSnapshot(snapshot);
  return snapshot;
}
