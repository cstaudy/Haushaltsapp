import { gcm } from '@noble/ciphers/aes.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { validateCloudSnapshot } from './cloudBackupSnapshot.mjs';

const MAGIC = Uint8Array.from([72, 65, 66, 75, 1]);
const RECOVERY_KEY = /^[A-Za-z0-9_-]{43}$/;

function recoveryBytes(value) {
  if (typeof value !== 'string' || !RECOVERY_KEY.test(value)) throw new Error('Wiederherstellungsschlüssel ungültig');
  return new TextEncoder().encode(value);
}

function importKey(recoveryKey) { return sha256(recoveryBytes(recoveryKey)); }

async function secureRandomBytes(length) {
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint8Array(length));
  const expoCrypto = await import('expo-crypto');
  return expoCrypto.getRandomBytesAsync(length);
}

export async function generateRecoveryKey() {
  const bytes = await secureRandomBytes(32);
  let value = '';
  for (const byte of bytes) value += String.fromCharCode(byte);
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 43);
}

export async function generateSecureId(prefix = '') {
  if (typeof prefix !== 'string' || !/^[A-Za-z0-9_-]{0,32}$/.test(prefix)) throw new Error('Ungültiger sicherer ID-Präfix');
  const bytes = await secureRandomBytes(16);
  return prefix + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function isRecoveryKey(value) { return typeof value === 'string' && RECOVERY_KEY.test(value); }

export async function encryptCloudSnapshot(snapshot, recoveryKey) {
  validateCloudSnapshot(snapshot);
  const iv = await secureRandomBytes(12);
  const plain = new TextEncoder().encode(JSON.stringify(snapshot));
  const ciphertext = gcm(importKey(recoveryKey), iv).encrypt(plain);
  const result = new Uint8Array(MAGIC.length + iv.length + ciphertext.length);
  result.set(MAGIC, 0); result.set(iv, MAGIC.length); result.set(ciphertext, MAGIC.length + iv.length);
  return result;
}

export async function decryptCloudSnapshot(ciphertext, recoveryKey) {
  const bytes = ciphertext instanceof Uint8Array ? ciphertext : new Uint8Array(ciphertext);
  if (bytes.length <= MAGIC.length + 12 + 16 || !MAGIC.every((value, index) => bytes[index] === value)) throw new Error('Cloud-Backupformat oder Verschlüsselung ungültig');
  const iv = bytes.slice(MAGIC.length, MAGIC.length + 12);
  const encrypted = bytes.slice(MAGIC.length + 12);
  let plain;
  try { plain = gcm(importKey(recoveryKey), iv).decrypt(encrypted); }
  catch (_) { throw new Error('Cloud-Backup konnte nicht entschlüsselt werden'); }
  let snapshot;
  try { snapshot = JSON.parse(new TextDecoder().decode(plain)); }
  catch (_) { throw new Error('Entschlüsseltes Cloud-Backup ist kein gültiges JSON'); }
  validateCloudSnapshot(snapshot);
  return snapshot;
}
