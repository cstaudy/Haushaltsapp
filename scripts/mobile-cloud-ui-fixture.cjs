// Isolated, in-memory synthetic backend for the enabled mobile Cloud UI test.
// It is deliberately not a Neon client and must never be used outside tests.
const http = require('node:http');
const { createHash, randomBytes } = require('node:crypto');

const port = Number(process.env.MOBILE_CLOUD_FIXTURE_PORT || 8787);
const token = randomBytes(24).toString('base64url');
// Test-only recovery handoff. The key lives only in this local fixture process;
// it is never written to a file, passed as an argument, or printed.
const syntheticRecoveryKey = randomBytes(32).toString('base64url').slice(0, 43);
const backups = new Map();
let nextId = 1;

function json(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(text);
}

function authorized(req) {
  return req.headers.authorization === `Bearer ${token}`;
}

function body(req) {
  return new Promise((resolve, reject) => {
    let text = '';
    req.on('data', chunk => { text += chunk; if (text.length > 16 * 1024 * 1024) reject(new Error('request too large')); });
    req.on('end', () => { try { resolve(text ? JSON.parse(text) : {}); } catch (_) { reject(new Error('invalid json')); } });
    req.on('error', reject);
  });
}

function manifestHash(parts) {
  return createHash('sha256').update(parts.map(part => `${part.index}:${part.sizeBytes}:${part.ciphertextSha256}`).join('|')).digest('hex');
}

function ciphertextHash(parts) {
  const chunks = parts.sort((a, b) => a.index - b.index).map(part => Buffer.from(part.bytesBase64, 'base64'));
  return createHash('sha256').update(Buffer.concat(chunks)).digest('hex');
}

async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (req.method === 'POST' && url.pathname === '/auth/login') return json(res, 200, { token, user: { id: 'synthetic_mobile_user', email: 'synthetic@example.invalid' } });
  // Local development-only login helper. It returns the same synthetic
  // session as the fixture login form without carrying a password at all.
  if (req.method === 'GET' && url.pathname === '/test/login') return json(res, 200, { token, user: { id: 'synthetic_mobile_user', email: 'synthetic@example.invalid' } });
  if (!authorized(req)) return json(res, 401, { error: 'synthetic authentication required' });
  // This endpoint exists only in the loopback fixture used by the local
  // development UI test. The app exposes its consumer only in __DEV__ with
  // EXPO_PUBLIC_MOBILE_CLOUD_UI_TEST=1.
  if (req.method === 'GET' && url.pathname === '/test/recovery-key') return json(res, 200, { recoveryKey: syntheticRecoveryKey });
  if (req.method === 'GET' && url.pathname === '/me') return json(res, 200, { id: 'synthetic_mobile_user', email: 'synthetic@example.invalid' });
  if (req.method === 'GET' && url.pathname === '/households') return json(res, 200, []);
  if (req.method === 'GET' && url.pathname === '/personal-entries') return json(res, 200, []);
  if (req.method === 'GET' && url.pathname === '/invitations/inbox') return json(res, 200, []);
  if (req.method === 'GET' && url.pathname === '/sync/snapshot') return json(res, 200, { snapshot_version: 1, households: [], personal_entries: [], shared_entries: [] });
  if (req.method === 'POST' && url.pathname === '/sync/receipts') return json(res, 200, { receipts: [] });
  if (req.method === 'GET' && url.pathname === '/cloud/usage') {
    const complete = [...backups.values()].filter(item => item.state === 'complete');
    return json(res, 200, { bytes: complete.reduce((sum, item) => sum + item.expectedBytes, 0), objects: complete.reduce((sum, item) => sum + item.parts.length, 0) });
  }
  if (req.method === 'GET' && url.pathname === '/cloud/backups') {
    return json(res, 200, [...backups.values()].filter(item => item.state === 'complete').sort((a, b) => String(b.completedAt || '').localeCompare(String(a.completedAt || ''))).map(({ parts, ...item }) => item));
  }
  if (req.method === 'POST' && url.pathname === '/cloud/backups') {
    const value = await body(req);
    if (!Number.isSafeInteger(value.expectedParts) || value.expectedParts < 1 || !Number.isSafeInteger(value.expectedBytes) || value.expectedBytes < 1 || !/^[0-9a-f]{64}$/.test(value.manifestSha256 || '')) return json(res, 400, { error: 'synthetic manifest invalid' });
    const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, '0')}`;
    backups.set(id, { id, state: 'pending', expectedParts: value.expectedParts, expectedBytes: value.expectedBytes, manifestSha256: value.manifestSha256, parts: [] });
    return json(res, 201, { id, state: 'pending', expectedParts: value.expectedParts, expectedBytes: value.expectedBytes });
  }
  const partMatch = url.pathname.match(/^\/cloud\/backups\/([^/]+)\/parts(?:\/(\d+))?$/);
  if (partMatch) {
    const item = backups.get(partMatch[1]); if (!item) return json(res, 404, { error: 'synthetic backup missing' });
    if (req.method === 'POST') {
      const value = await body(req); if (!Number.isSafeInteger(value.partIndex) || typeof value.ciphertextBase64 !== 'string') return json(res, 400, { error: 'synthetic part invalid' });
      item.parts = item.parts.filter(part => part.index !== value.partIndex); item.parts.push({ index: value.partIndex, bytesBase64: value.ciphertextBase64 });
      return json(res, 201, { accepted: true });
    }
    if (req.method === 'GET') {
      const part = item.parts.find(value => value.index === Number(partMatch[2])); if (!part) return json(res, 404, { error: 'synthetic part missing' });
      return json(res, 200, { partIndex: part.index, ciphertextBase64: part.bytesBase64 });
    }
  }
  const completeMatch = url.pathname.match(/^\/cloud\/backups\/([^/]+)\/complete$/);
  if (req.method === 'POST' && completeMatch) {
    const item = backups.get(completeMatch[1]); if (!item) return json(res, 404, { error: 'synthetic backup missing' });
    const value = await body(req); const manifestParts = Array.isArray(value.manifestParts) ? value.manifestParts : [];
    const actualBytes = item.parts.reduce((sum, part) => sum + Buffer.byteLength(Buffer.from(part.bytesBase64, 'base64')), 0);
    if (manifestParts.length !== item.expectedParts || actualBytes !== item.expectedBytes || manifestHash(manifestParts) !== item.manifestSha256) return json(res, 409, { error: 'synthetic completion verification failed' });
    item.state = 'complete'; item.ciphertextSha256 = ciphertextHash(item.parts); item.completedAt = new Date().toISOString();
    return json(res, 200, { id: item.id, state: item.state, expectedParts: item.expectedParts, expectedBytes: item.expectedBytes, bytes: item.expectedBytes, ciphertextSha256: item.ciphertextSha256, completedAt: item.completedAt });
  }
  return json(res, 404, { error: 'synthetic endpoint not found' });
}

http.createServer((req, res) => { handler(req, res).catch(error => json(res, 500, { error: error.message === 'request too large' ? error.message : 'synthetic fixture failure' })); }).listen(port, '127.0.0.1', () => { process.stdout.write(`MOBILE_CLOUD_UI_FIXTURE_READY:${port}\n`); });
