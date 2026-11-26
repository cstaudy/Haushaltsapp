const DEFAULT_PART_SIZE = 256 * 1024;
const encode = bytes => { let text = ''; for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(text); };
const decode = value => { const text = atob(value); const bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i); return bytes; };
const sha256Hex = async bytes => { const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); let hash = ''; for (const byte of digest) hash += byte.toString(16).padStart(2, '0'); return hash; };

export function createCloudBackupHttpTransport({ baseUrl = process.env.EXPO_PUBLIC_API_URL || '', requestProvider = () => ({}), fetchImpl = (...args) => fetch(...args), partSize = DEFAULT_PART_SIZE } = {}) {
  if (!Number.isSafeInteger(partSize) || partSize < 1 || partSize > 4 * 1024 * 1024) throw new Error('Ungültige Cloud-Partgröße');
  const call = async (path, options = {}) => {
    const provided = requestProvider() || {};
    const headers = { ...(provided.headers || provided), ...(options.body === undefined ? {} : { 'content-type': 'application/json' }) };
    const response = await fetchImpl(`${baseUrl}${path}`, { ...options, headers });
    const data = await response.json(); if (!response.ok) throw new Error(data?.error || 'Cloud-Anfrage fehlgeschlagen'); return data;
  };
  return Object.freeze({
    async upload({ owner, ciphertext, ciphertextSha256, onProgress } = {}) {
      const bytes = ciphertext instanceof Uint8Array ? ciphertext : new Uint8Array(ciphertext); const parts = [];
      for (let offset = 0, index = 0; offset < bytes.length; offset += partSize, index += 1) parts.push({ index, bytes: bytes.slice(offset, Math.min(offset + partSize, bytes.length)) });
      if (!parts.length || !/^[0-9a-f]{64}$/.test(ciphertextSha256 || '')) throw new Error('Verschlüsselte Backupbytes oder Prüfsumme fehlen');
      const manifestParts = []; for (const part of parts) manifestParts.push({ index: part.index, sizeBytes: part.bytes.length, ciphertextSha256: await sha256Hex(part.bytes) });
      const manifestSha256 = await sha256Hex(new TextEncoder().encode(manifestParts.map(part => `${part.index}:${part.sizeBytes}:${part.ciphertextSha256}`).join('|')));
      const prepared = await call('/cloud/backups', { method: 'POST', body: JSON.stringify({ requestId: `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`, manifestVersion: 2, manifestSha256, expectedParts: parts.length, expectedBytes: bytes.length }) });
      let uploaded = 0;
      for (const part of parts) { await call(`/cloud/backups/${prepared.id}/parts`, { method: 'POST', body: JSON.stringify({ partIndex: part.index, ciphertextBase64: encode(part.bytes) }) }); uploaded += part.bytes.length; if (onProgress) onProgress({ uploadedBytes: uploaded, totalBytes: bytes.length }); }
      await call(`/cloud/backups/${prepared.id}/complete`, { method: 'POST', body: JSON.stringify({ manifestParts }) }); return { id: prepared.id, owner, state: 'complete', bytes: bytes.length, ciphertextSha256 };
    },
    async list({ owner } = {}) { return (await call('/cloud/backups')).map(row => ({ ...row, owner, bytes: row.bytes ?? row.expectedBytes })); },
    async usage() { return call('/cloud/usage'); },
    async download({ id } = {}) { const backup = (await call('/cloud/backups')).find(row => row.id === id && row.state === 'complete'); if (!backup) throw new Error('Sicherung nicht verfügbar'); const chunks = []; for (let index = 0; index < Number(backup.expectedParts); index += 1) chunks.push(decode((await call(`/cloud/backups/${id}/parts/${index}`)).ciphertextBase64)); const result = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0)); let offset = 0; for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; } return result; },
  });
}
