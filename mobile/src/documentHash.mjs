import { sha256 } from '@noble/hashes/sha2.js';

function decodeBase64(value) {
  if (typeof value !== 'string' || value.length === 0) throw new Error('Dateiinhalt fehlt');
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function sha256Base64(value) {
  return Array.from(sha256(decodeBase64(value)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function sha256Bytes(value) {
  if (!(value instanceof Uint8Array)) throw new Error('Dateibytes fehlen');
  return Array.from(sha256(value), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function assertSha256(expected, actual) {
  if (!/^[0-9a-f]{64}$/.test(String(expected || '')) || actual !== expected) throw new Error('Dateiintegrität konnte nicht bestätigt werden');
  return true;
}

export async function sha256Blob(blob) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('Datei-Hash ist nicht verfügbar');
  return sha256Bytes(new Uint8Array(await blob.arrayBuffer()));
}

export async function sha256File(fileSystem, uri) {
  if (!fileSystem || typeof fileSystem.readAsStringAsync !== 'function' || typeof uri !== 'string' || !uri) throw new Error('Datei-Hash ist nicht verfügbar');
  const encoded = await fileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  return sha256Base64(encoded);
}
