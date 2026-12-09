'use strict';

const crypto = require('node:crypto');
const { validateSnapshot } = require('./cloud-backup-contract.cjs');

const FLAG = 'CLOUD_BACKUP_FEATURE_ENABLED';
const MIN_INTERVAL_MINUTES = 15;
const MAX_INTERVAL_MINUTES = 60 * 24 * 31;

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function enabled(env = process.env) {
  return env[FLAG] === '1' && env.CLOUD_STORAGE_EXPERIMENTAL === '1' && env.NODE_ENV !== 'production';
}
function actor(request) {
  const value = request?.actor;
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) fail('Authentifizierte Identität erforderlich', 401);
  return value;
}
function validSchedule(config) {
  if (!config || typeof config.enabled !== 'boolean' || !Number.isSafeInteger(config.intervalMinutes) || config.intervalMinutes < MIN_INTERVAL_MINUTES || config.intervalMinutes > MAX_INTERVAL_MINUTES || typeof config.wifiOnly !== 'boolean') fail('Ungültige automatische Sicherung');
  return Object.freeze({ enabled: config.enabled, intervalMinutes: config.intervalMinutes, wifiOnly: config.wifiOnly });
}
function hash(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function bytes(value) { if (Buffer.isBuffer(value)) return Buffer.from(value); if (value instanceof Uint8Array) return Buffer.from(value); fail('Verschlüsselte Backupbytes erforderlich'); }

function createCloudBackupFeature({ env = process.env, snapshotProvider, cryptoProvider, transport, metadataStore, recoveryProvider, clock = () => Date.now() } = {}) {
  if (!snapshotProvider || typeof snapshotProvider.create !== 'function') fail('Cloud-Snapshotprovider fehlt', 503);
  if (!cryptoProvider || typeof cryptoProvider.encrypt !== 'function' || typeof cryptoProvider.decrypt !== 'function') fail('Cloud-Kryptografieprovider fehlt', 503);
  if (!transport || typeof transport.upload !== 'function' || typeof transport.list !== 'function' || typeof transport.download !== 'function') fail('Cloud-Transport fehlt', 503);
  const metadata = metadataStore || { async get() { return {}; }, async set() {} };
  const recovery = recoveryProvider || {
    async setup() { fail('Wiederherstellungsschlüssel ist nicht verbunden', 503); },
    async verify() { fail('Wiederherstellungsschlüssel ist nicht verbunden', 503); }
  };
  let schedule = null;
  const previews = new Map();

  function requireEnabled() { if (!enabled(env)) fail('Cloud-Backup ist deaktiviert', 503); }
  async function listBackups(request) {
    requireEnabled();
    const owner = actor(request);
    const list = await transport.list({ owner });
    return list.filter(item => item && (!item.owner || item.owner === owner)).map(item => Object.freeze({ ...item }));
  }
  async function createNow(request, { onProgress } = {}) {
    requireEnabled();
    const owner = actor(request);
    const snapshot = await snapshotProvider.create({ owner });
    validateSnapshot(snapshot);
    const encrypted = bytes(await cryptoProvider.encrypt(snapshot));
    const checksum = hash(encrypted);
    const result = await transport.upload({ owner, ciphertext: encrypted, ciphertextSha256: checksum, onProgress });
    if (!result || result.state !== 'complete' || result.ciphertextSha256 !== checksum || Number(result.bytes) !== encrypted.length) fail('Cloud-Backup wurde nicht vollständig bestätigt', 502);
    const record = Object.freeze({ id: result.id, owner, state: 'complete', bytes: encrypted.length, ciphertextSha256: checksum, completedAt: new Date(clock()).toISOString() });
    await metadata.set(`last-success:${owner}`, record);
    return record;
  }
  async function lastSuccessful(request) {
    requireEnabled();
    return metadata.get(`last-success:${actor(request)}`);
  }
  async function storageUsage(request) {
    requireEnabled();
    if (typeof transport.usage !== 'function') fail('Speicherverbrauch nicht verfügbar', 503);
    return transport.usage({ owner: actor(request) });
  }
  async function configureSchedule(request, config) {
    requireEnabled();
    const owner = actor(request);
    schedule = validSchedule(config);
    await metadata.set(`schedule:${owner}`, schedule);
    return schedule;
  }
  async function getSchedule(request) {
    requireEnabled();
    return metadata.get(`schedule:${actor(request)}`) || schedule || Object.freeze({ enabled: false, intervalMinutes: 1440, wifiOnly: true });
  }
  async function runAutomatic(request, { networkType = 'unknown' } = {}) {
    const config = await getSchedule(request);
    if (!config.enabled) return { status: 'disabled' };
    if (config.wifiOnly && networkType !== 'wifi') return { status: 'skipped', reason: 'wifi-required' };
    const last = await lastSuccessful(request);
    if (last && clock() - Date.parse(last.completedAt) < config.intervalMinutes * 60 * 1000) return { status: 'skipped', reason: 'interval-not-due' };
    return { status: 'started', result: await createNow(request) };
  }
  async function interrupted(request) {
    requireEnabled();
    return (await listBackups(request)).filter(item => item.state === 'pending' || item.state === 'interrupted');
  }
  async function setupRecoveryKey(request) {
    requireEnabled();
    return recovery.setup({ owner: actor(request) });
  }
  async function verifyRecoveryKey(request) {
    requireEnabled();
    return recovery.verify({ owner: actor(request) });
  }
  async function prepareRestore(request, backupId) {
    requireEnabled();
    const owner = actor(request);
    const item = (await listBackups(request)).find(candidate => candidate.id === backupId && candidate.state === 'complete');
    if (!item) fail('Sicherung nicht verfügbar', 404);
    const downloaded = bytes(await transport.download({ owner, id: backupId }));
    if (hash(downloaded) !== item.ciphertextSha256 || downloaded.length !== Number(item.bytes)) fail('Sicherungsintegrität fehlgeschlagen', 422);
    const snapshot = await cryptoProvider.decrypt(downloaded);
    validateSnapshot(snapshot);
    const token = crypto.randomBytes(24).toString('hex');
    previews.set(token, { owner, backupId, checksum: item.ciphertextSha256 });
    return Object.freeze({ token, backupId, exportedAt: snapshot.exportedAt, counts: Object.freeze(Object.fromEntries(['finance', 'accounts', 'bookings', 'categories', 'savingsGoals', 'budgets', 'recurringBookings', 'households', 'receipts', 'documents'].map(name => [name, snapshot[name].length]))) });
  }
  async function confirmRestore(request, { token, confirm = false, restore } = {}) {
    requireEnabled();
    if (confirm !== true || typeof token !== 'string') fail('Ausdrückliche Wiederherstellungsbestätigung erforderlich', 400);
    const prepared = previews.get(token);
    if (!prepared || prepared.owner !== actor(request)) fail('Wiederherstellungsvorschau abgelaufen', 409);
    if (!restore || typeof restore.apply !== 'function') fail('Restore-Adapter fehlt', 503);
    const downloaded = bytes(await transport.download({ owner: prepared.owner, id: prepared.backupId }));
    if (hash(downloaded) !== prepared.checksum) fail('Sicherungsintegrität nach Vorschau fehlgeschlagen', 422);
    const snapshot = await cryptoProvider.decrypt(downloaded);
    validateSnapshot(snapshot);
    const result = await restore.apply(snapshot);
    previews.delete(token);
    return Object.freeze({ restored: true, result });
  }
  return Object.freeze({ enabled: () => enabled(env), createNow, lastSuccessful, list: listBackups, storageUsage, configureSchedule, getSchedule, runAutomatic, interrupted, setupRecoveryKey, verifyRecoveryKey, prepareRestore, confirmRestore });
}

module.exports = Object.freeze({ FLAG, MIN_INTERVAL_MINUTES, MAX_INTERVAL_MINUTES, enabled, createCloudBackupFeature });
