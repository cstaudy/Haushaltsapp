'use strict';

const crypto = require('node:crypto');
const MAX_BODY_BYTES = 16 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }

function sendJson(res, status, value) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store, max-age=0',
    'pragma': 'no-cache',
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(value));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Anfrage zu groß.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(Object.assign(new Error('Ungültiges JSON.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function validDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function createBankConnectionHttpRoutes({ service, authenticate } = {}) {
  if (!service || !['start', 'finish', 'list', 'review', 'disconnect'].every(name => typeof service[name] === 'function')
    || typeof authenticate !== 'function') throw new Error('Bankrouten benötigen Dienst und Authentifizierung.');

  return Object.freeze({
    async handle({ req, res, method, path }) {
      if (!path.startsWith('/bank/')) return false;

      if (method === 'GET' && path === '/bank/callback') {
        const url = new URL(req.url, 'https://local.invalid');
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        if (url.searchParams.has('error') || !code || !state) fail('Bankfreigabe wurde nicht abgeschlossen.', 400);
        await service.finish({ code, state });
        const nonce = crypto.randomBytes(18).toString('base64url');
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store, max-age=0',
          'pragma': 'no-cache',
          'referrer-policy': 'no-referrer',
          'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'`,
          'x-content-type-options': 'nosniff',
        });
        res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bankverbindung</title><p>Die Freigabe wurde verarbeitet. Kehre zur Haushaltsapp zurück.</p><script nonce="${nonce}">history.replaceState(null,'','/bank/callback')</script>`);
        return true;
      }

      const ownerUserId = await authenticate(req);
      if (typeof ownerUserId !== 'string' || !UUID.test(ownerUserId)) fail('Anmeldung erforderlich.', 401);
      if (method === 'GET' && path === '/bank/connections') {
        sendJson(res, 200, { connections: service.list(ownerUserId) });
        return true;
      }
      if (method === 'POST' && path === '/bank/connections/authorization') {
        sendJson(res, 200, await service.start(ownerUserId));
        return true;
      }

      let match = path.match(/^\/bank\/connections\/([0-9a-f-]+)\/review$/i);
      if (method === 'POST' && match && UUID.test(match[1])) {
        const input = await readJson(req);
        if (!validDate(input.dateFrom) || !validDate(input.dateTo) || input.dateTo < input.dateFrom) fail('Bitte einen gültigen Umsatzzeitraum wählen.');
        const review = await service.review(ownerUserId, match[1], { dateFrom: input.dateFrom, dateTo: input.dateTo });
        sendJson(res, 200, { review, requiresConfirmation: true });
        return true;
      }
      match = path.match(/^\/bank\/connections\/([0-9a-f-]+)$/i);
      if (method === 'DELETE' && match && UUID.test(match[1])) {
        const input = await readJson(req);
        if (input.confirmed !== true) fail('Trennen muss ausdrücklich bestätigt werden.', 400);
        const disconnected = await service.disconnect(ownerUserId, match[1], { confirmed: true });
        sendJson(res, disconnected ? 200 : 404, { disconnected });
        return true;
      }
      fail('Endpunkt nicht gefunden.', 404);
    },
  });
}

module.exports = Object.freeze({ createBankConnectionHttpRoutes });
