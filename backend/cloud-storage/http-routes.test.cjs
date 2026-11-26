'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createCloudBackupHttpRoutes } = require('./http-routes.cjs');

const id = '12345678-1234-1234-1234-123456789abc';
function request(method, path, value) {
  const req = new EventEmitter();
  req.method = method;
  req.url = path;
  process.nextTick(() => { if (value !== undefined) req.emit('data', JSON.stringify(value)); req.emit('end'); });
  return req;
}
function response() {
  return { status: null, data: '', writeHead(status) { this.status = status; }, end(value) { this.data = value; } };
}

test('cloud HTTP transport passes authenticated encrypted bytes only', async () => {
  const calls = [];
  const api = {
    async prepareBackup(requestValue, input) { calls.push(['prepare', requestValue.actor, input]); return { id, state: 'pending' }; },
    async uploadBackupPart(requestValue, input) { calls.push(['part', requestValue.actor, input]); return { index: input.partIndex }; },
    async completeBackup(requestValue, backupId, parts) { calls.push(['complete', requestValue.actor, backupId, parts]); return { id: backupId, state: 'complete' }; },
    async listBackups(requestValue) { calls.push(['list', requestValue.actor]); return []; },
    async storageUsage(requestValue) { calls.push(['usage', requestValue.actor]); return { bytes: 0, objects: 0 }; },
    async downloadBackupPart() { return Buffer.from('ciphertext'); },
  };
  const routes = createCloudBackupHttpRoutes({ cloudApi: api, authenticate: async () => 'user_A' });
  const prepared = response();
  assert.equal(await routes.handle({ req: request('POST', '/cloud/backups', { requestId: 'request_1', manifestVersion: 2, manifestSha256: 'a'.repeat(64), expectedParts: 1, expectedBytes: 11 }), res: prepared, method: 'POST', path: '/cloud/backups' }), true);
  assert.equal(prepared.status, 201);
  const part = response();
  assert.equal(await routes.handle({ req: request('POST', `/cloud/backups/${id}/parts`, { partIndex: 0, ciphertextBase64: Buffer.from('ciphertext').toString('base64') }), res: part, method: 'POST', path: `/cloud/backups/${id}/parts` }), true);
  assert.equal(part.status, 200);
  assert.equal(calls[1][2].ciphertext.toString(), 'ciphertext');
  const downloaded = response();
  await routes.handle({ req: request('GET', `/cloud/backups/${id}/parts/0`), res: downloaded, method: 'GET', path: `/cloud/backups/${id}/parts/0` });
  assert.deepEqual(JSON.parse(downloaded.data), { ciphertextBase64: Buffer.from('ciphertext').toString('base64') });
  assert.equal(calls.every(call => call[1] === 'user_A'), true);
});

test('cloud HTTP transport rejects malformed or unknown cloud paths', async () => {
  const routes = createCloudBackupHttpRoutes({ cloudApi: {}, authenticate: async () => 'user_A' });
  await assert.rejects(routes.handle({ req: request('POST', '/cloud/backups', { ciphertextBase64: 'not relevant' }), res: response(), method: 'POST', path: '/cloud/backups/nope/parts' }), /Endpunkt/);
});
