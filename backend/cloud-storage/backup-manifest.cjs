'use strict';

const crypto = require('node:crypto');

function fail(message) { throw Object.assign(new Error(message), { status: 400 }); }

function manifestPartLine(part) {
  if (!part || !Number.isSafeInteger(part.index) || part.index < 0 || !Number.isSafeInteger(part.sizeBytes) || part.sizeBytes < 1 || typeof part.ciphertextSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(part.ciphertextSha256)) {
    fail('Ungültiger Backup-Part im Manifest');
  }
  return `${part.index}:${part.sizeBytes}:${part.ciphertextSha256}`;
}

function canonicalBackupManifest(parts) {
  if (!Array.isArray(parts) || parts.length < 1) fail('Backup-Manifest fehlt');
  const ordered = parts.map(manifestPartLine).sort((a, b) => Number(a.split(':', 1)[0]) - Number(b.split(':', 1)[0]));
  return ordered.join('|');
}

function backupManifestSha256(parts) {
  return crypto.createHash('sha256').update(canonicalBackupManifest(parts), 'utf8').digest('hex');
}

module.exports = Object.freeze({ canonicalBackupManifest, backupManifestSha256 });
