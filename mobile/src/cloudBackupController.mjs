import { createCloudSnapshot, validateCloudSnapshot } from './cloudBackupSnapshot.mjs';
import { decryptCloudSnapshot, encryptCloudSnapshot, generateRecoveryKey, generateSecureId, isRecoveryKey } from './cloudBackupCrypto.mjs';
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js';

const OWNER = /^[A-Za-z0-9_-]{1,128}$/;
const HASH = /^[0-9a-f]{64}$/;

async function sha256(bytes) {
  return Array.from(nobleSha256(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function requiredOwner(value) {
  if (typeof value !== 'string' || !OWNER.test(value)) throw new Error('Authentifizierte Cloud-Identität fehlt');
  return value;
}

function memoryStore() {
  const values = new Map();
  return { async get(key) { return values.get(key); }, async set(key, value) { values.set(key, value); } };
}

export function createAuthenticatedCloudBackupController({ transport, owner, snapshotProvider, restoreProvider, recoveryStore = memoryStore(), metadataStore = memoryStore(), clock = () => Date.now() } = {}) {
  if (!transport || typeof transport.upload !== 'function' || typeof transport.list !== 'function' || typeof transport.download !== 'function') throw new Error('Authentifizierter Cloud-Transport fehlt');
  if (!snapshotProvider || typeof snapshotProvider.create !== 'function') throw new Error('Cloud-Snapshotprovider fehlt');
  if (!restoreProvider || typeof restoreProvider.preview !== 'function' || typeof restoreProvider.apply !== 'function') throw new Error('Cloud-Restoreprovider fehlt');
  const actor = requiredOwner(owner);
  const previews = new Map();
  const recoveryKeyName = `cloud_recovery_key_${actor}`;
  const lastSuccessName = `cloud_last_success_${actor}`;
  const scheduleName = `cloud_schedule_${actor}`;

  async function keyFromStore() {
    const key = await recoveryStore.get(recoveryKeyName);
    if (!isRecoveryKey(key)) throw new Error('Wiederherstellungsschlüssel wurde auf diesem Gerät nicht eingerichtet');
    return key;
  }

  async function createNow({ onProgress } = {}) {
    const key = await keyFromStore();
    const snapshot = await snapshotProvider.create({ owner: actor });
    validateCloudSnapshot(snapshot);
    const ciphertext = await encryptCloudSnapshot(snapshot, key);
    const checksum = await sha256(ciphertext);
    if (!HASH.test(checksum)) throw new Error('Cloud-Backup-Prüfsumme konnte nicht erstellt werden');
    const result = await transport.upload({ owner: actor, ciphertext, ciphertextSha256: checksum, onProgress });
    if (!result || result.state !== 'complete' || result.ciphertextSha256 !== checksum || Number(result.bytes) !== ciphertext.length) throw new Error('Cloud-Backup wurde nicht vollständig bestätigt');
    const record = Object.freeze({ id: result.id, owner: actor, state: 'complete', bytes: ciphertext.length, ciphertextSha256: checksum, completedAt: new Date(clock()).toISOString() });
    await metadataStore.set(lastSuccessName, record);
    return record;
  }

  async function list() { return transport.list({ owner: actor }); }
  async function storageUsage() { if (typeof transport.usage !== 'function') throw new Error('Speicherverbrauch nicht verfügbar'); return transport.usage({ owner: actor }); }
  async function lastSuccessful() { return metadataStore.get(lastSuccessName); }
  async function configureSchedule({ intervalMinutes = 0, wifiOnly = true } = {}) {
    if (!Number.isSafeInteger(intervalMinutes) || intervalMinutes < 0 || intervalMinutes > 44640 || typeof wifiOnly !== 'boolean') throw new Error('Ungültiger Sicherungszeitplan');
    const value = Object.freeze({ enabled: intervalMinutes > 0, intervalMinutes, wifiOnly });
    await metadataStore.set(scheduleName, value); return value;
  }
  async function getSchedule() { return (await metadataStore.get(scheduleName)) || Object.freeze({ enabled: false, intervalMinutes: 0, wifiOnly: true }); }
  async function setupRecoveryKey() {
    const existing = await recoveryStore.get(recoveryKeyName);
    const key = isRecoveryKey(existing) ? existing : await generateRecoveryKey();
    await recoveryStore.set(recoveryKeyName, key);
    return Object.freeze({ configured: true, recoveryKey: key });
  }
  async function verifyRecoveryKey({ recoveryKey } = {}) {
    const candidate = recoveryKey || await recoveryStore.get(recoveryKeyName);
    if (!isRecoveryKey(candidate)) return false;
    const listItems = await list();
    if (!listItems.some(item => item.state === 'complete')) {
      const configured = await recoveryStore.get(recoveryKeyName);
      return isRecoveryKey(configured) && configured === candidate;
    }
    try { await decryptCloudSnapshot(await transport.download({ owner: actor, id: listItems.find(item => item.state === 'complete').id }), candidate); await recoveryStore.set(recoveryKeyName, candidate); return true; }
    catch (_) { return false; }
  }
  async function prepareRestore({ backupId } = {}) {
    const key = await keyFromStore();
    const listItems = await list();
    const selected = backupId ? listItems.find(item => item.id === backupId) : listItems.find(item => item.state === 'complete');
    if (!selected || selected.state !== 'complete') throw new Error('Keine vollständige Sicherung verfügbar');
    const encrypted = await transport.download({ owner: actor, id: selected.id });
    const checksum = await sha256(encrypted);
    if ((selected.ciphertextSha256 && checksum !== selected.ciphertextSha256) || encrypted.length !== Number(selected.bytes ?? selected.expectedBytes)) throw new Error('Sicherungsintegrität fehlgeschlagen');
    const snapshot = await decryptCloudSnapshot(encrypted, key);
    const preview = await restoreProvider.preview(snapshot);
    const token = await generateSecureId('restore-');
    previews.set(token, { backupId: selected.id, checksum });
    return Object.freeze({ token, backupId: selected.id, exportedAt: snapshot.exportedAt, counts: preview.counts || {} });
  }
  async function confirmRestore({ token, confirm = false } = {}) {
    if (confirm !== true || typeof token !== 'string') throw new Error('Ausdrückliche Wiederherstellungsbestätigung erforderlich');
    const prepared = previews.get(token); if (!prepared) throw new Error('Wiederherstellungsvorschau abgelaufen');
    const key = await keyFromStore();
    const encrypted = await transport.download({ owner: actor, id: prepared.backupId });
    if (await sha256(encrypted) !== prepared.checksum) throw new Error('Sicherungsintegrität nach Vorschau fehlgeschlagen');
    const snapshot = await decryptCloudSnapshot(encrypted, key);
    const result = await restoreProvider.apply(snapshot, { explicitConfirmation: true, restoreId: `${prepared.backupId}:${prepared.checksum}` });
    previews.delete(token);
    return Object.freeze({ restored: true, result });
  }
  return Object.freeze({ createNow, list, storageUsage, lastSuccessful, configureSchedule, getSchedule, setupRecoveryKey, verifyRecoveryKey, prepareRestore, confirmRestore });
}

export { sha256 as cloudBackupSha256 };
