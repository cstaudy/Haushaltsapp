'use strict';

const MAX_JSON_BYTES = 16 * 1024 * 1024;

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function json(req) {
  return new Promise((resolve, reject) => {
    let text = '';
    req.on('data', chunk => {
      text += chunk;
      if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BYTES) reject(Object.assign(new Error('Anfrage zu groß'), { status: 413 }));
    });
    req.on('end', () => {
      try { resolve(text ? JSON.parse(text) : {}); } catch (_) { reject(Object.assign(new Error('Ungültiges JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(JSON.stringify(data));
}
function base64(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) fail('Verschlüsselte Backupbytes erforderlich');
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length === 0 || bytes.toString('base64') !== value) fail('Ungültige verschlüsselte Backupbytes');
  return bytes;
}
function uuid(value) { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value); }

function createCloudBackupHttpRoutes({ cloudApi, authenticate } = {}) {
  if (!cloudApi || typeof authenticate !== 'function') throw new Error('Cloud route dependencies are required');
  return Object.freeze({
    async handle({ req, res, method, path }) {
      if (!path.startsWith('/cloud/')) return false;
      const request = { req, actor: await authenticate(req) };
      if (method === 'GET' && path === '/cloud/backups') { send(res, 200, await cloudApi.listBackups(request)); return true; }
      if (method === 'GET' && path === '/cloud/usage') { send(res, 200, await cloudApi.storageUsage(request)); return true; }
      let match = path.match(/^\/cloud\/backups\/([^/]+)\/parts\/(\d+)$/);
      if (method === 'GET' && match && uuid(match[1])) {
        const bytes = await cloudApi.downloadBackupPart(request, match[1], Number(match[2]));
        send(res, 200, { ciphertextBase64: Buffer.from(bytes).toString('base64') });
        return true;
      }
      match = path.match(/^\/cloud\/backups\/([^/]+)\/parts$/);
      if (method === 'POST' && match && uuid(match[1])) {
        const input = await json(req);
        const result = await cloudApi.uploadBackupPart(request, { backupId: match[1], partIndex: input.partIndex, ciphertext: base64(input.ciphertextBase64) });
        send(res, 200, result); return true;
      }
      match = path.match(/^\/cloud\/backups\/([^/]+)\/complete$/);
      if (method === 'POST' && match && uuid(match[1])) {
        const input = await json(req);
        const result = await cloudApi.completeBackup(request, match[1], input.manifestParts);
        send(res, 200, result); return true;
      }
      match = path.match(/^\/cloud\/backups\/([^/]+)$/);
      if (method === 'POST' && match && uuid(match[1])) fail('Ungültiger Backup-Pfad');
      if (method === 'POST' && path === '/cloud/backups') {
        const input = await json(req);
        const result = await cloudApi.prepareBackup(request, {
          requestId: input.requestId,
          manifestVersion: input.manifestVersion,
          manifestSha256: input.manifestSha256,
          ciphertextSha256: input.ciphertextSha256,
          expectedParts: input.expectedParts,
          expectedBytes: input.expectedBytes,
        });
        send(res, 201, result); return true;
      }
      fail('Endpunkt nicht gefunden', 404);
    },
  });
}

module.exports = Object.freeze({ createCloudBackupHttpRoutes });
