'use strict';

const crypto = require('node:crypto');

const API_ORIGIN = 'https://api.enablebanking.com';
const AUTH_ORIGIN = 'https://auth.enablebanking.com';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID = /^[A-Za-z0-9._:-]{1,200}$/;

function b64url(value) {
  return Buffer.from(value).toString('base64url');
}

function makeJwt(appId, privateKey, nowSeconds) {
  const header = b64url(JSON.stringify({ typ: 'JWT', alg: 'RS256', kid: appId }));
  const payload = b64url(JSON.stringify({ iss: 'enablebanking.com', aud: 'api.enablebanking.com', iat: nowSeconds, exp: nowSeconds + 300 }));
  const input = `${header}.${payload}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url');
  return `${input}.${signature}`;
}

function validDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function createEnableBankingClient({ appId, privateKeyPem, redirectUrl, fetchImpl = globalThis.fetch, now = Date.now, timeoutMs = 10_000 } = {}) {
  if (typeof appId !== 'string' || !UUID.test(appId)) throw new Error('Enable Banking App-ID fehlt oder ist ungültig.');
  if (typeof privateKeyPem !== 'string' || privateKeyPem.length < 100 || privateKeyPem.length > 16_384) throw new Error('Enable Banking Signaturschlüssel fehlt oder ist ungültig.');
  if (typeof fetchImpl !== 'function' || typeof now !== 'function' || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30_000) throw new Error('Enable Banking Client-Konfiguration ungültig.');
  let callback;
  try { callback = new URL(redirectUrl); } catch { throw new Error('Enable Banking Rücksprungadresse fehlt oder ist ungültig.'); }
  if (callback.protocol !== 'https:' || callback.username || callback.password || callback.search || callback.hash) throw new Error('Enable Banking Rücksprungadresse muss eine feste HTTPS-Adresse sein.');

  let privateKey;
  try { privateKey = crypto.createPrivateKey(privateKeyPem); }
  catch { throw new Error('Enable Banking Signaturschlüssel ist ungültig.'); }
  if (privateKey.asymmetricKeyType !== 'rsa' || (privateKey.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) throw new Error('Enable Banking benötigt einen RSA-Schlüssel mit mindestens 2048 Bit.');

  async function request(method, path, body) {
    let target;
    try { target = new URL(path, API_ORIGIN); } catch { throw new Error('Bankoperation ist nicht freigegeben.'); }
    if (target.origin !== API_ORIGIN || path.includes('/payments')) throw new Error('Bankoperation ist nicht freigegeben.');
    const allowed = (method === 'GET' && (target.pathname === '/aspsps' || /^\/sessions\/[0-9a-f-]{36}$/i.test(target.pathname) || /^\/accounts\/[A-Za-z0-9._:-]{1,200}\/(?:balances|transactions)$/.test(target.pathname)))
      || (method === 'POST' && ['/auth', '/sessions'].includes(target.pathname))
      || (method === 'DELETE' && /^\/sessions\/[0-9a-f-]{36}$/i.test(target.pathname));
    if (!allowed) throw new Error('Bankoperation ist nicht freigegeben.');
    const jwt = makeJwt(appId, privateKey, Math.floor(now() / 1000));
    let response;
    try {
      response = await fetchImpl(`${API_ORIGIN}${path}`, {
        method,
        headers: { authorization: `Bearer ${jwt}`, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new Error('Bankanbieter derzeit nicht erreichbar. Es wurden keine Buchungen angelegt.');
    }
    if (!response || !Number.isInteger(response.status)) throw new Error('Unerwartete Antwort des Bankanbieters.');
    if (!response.ok) throw new Error(`Bankanbieter meldet HTTP ${response.status}. Es wurden keine Buchungen angelegt.`);
    let value;
    try { value = await response.json(); }
    catch { throw new Error('Bankanbieter lieferte keine gültigen JSON-Daten.'); }
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Bankanbieter lieferte ein ungültiges Datenformat.');
    return value;
  }

  return Object.freeze({
    async listAspsps(country = 'DE') {
      if (!/^[A-Z]{2}$/.test(country)) throw new Error('Ländercode ungültig.');
      return request('GET', `/aspsps?country=${encodeURIComponent(country)}`);
    },
    async startAuthorization({ bankName, country = 'DE', state, validUntil } = {}) {
      if (typeof bankName !== 'string' || bankName.trim().length < 2 || bankName.length > 160) throw new Error('Bankauswahl ungültig.');
      if (!/^[A-Z]{2}$/.test(country)) throw new Error('Ländercode ungültig.');
      if (typeof state !== 'string' || !UUID.test(state)) throw new Error('Autorisierungsstatus ungültig.');
      const expiry = Date.parse(validUntil);
      const current = now();
      if (!Number.isFinite(expiry) || expiry <= current || expiry > current + 90 * 24 * 60 * 60 * 1000) throw new Error('Gültigkeitsdauer der Bankzustimmung ungültig.');
      const value = await request('POST', '/auth', {
        access: { balances: true, transactions: true, valid_until: validUntil },
        aspsp: { name: bankName.trim(), country },
        state,
        redirect_url: callback.toString(),
        psu_type: 'personal',
      });
      let authUrl;
      try { authUrl = new URL(value.url); } catch { throw new Error('Bankanbieter lieferte keine gültige Freigabeadresse.'); }
      if (authUrl.origin !== AUTH_ORIGIN || value.authorization_id !== authUrl.searchParams.get('sessionid')) throw new Error('Bankanbieter lieferte eine nicht freigegebene Autorisierungsadresse.');
      return Object.freeze({ url: authUrl.toString(), authorizationId: value.authorization_id });
    },
    async authorizeSession(code) {
      if (typeof code !== 'string' || code.length < 1 || code.length > 4096 || /[\u0000-\u001f\u007f]/.test(code)) throw new Error('Autorisierungscode ungültig.');
      return request('POST', '/sessions', { code });
    },
    async getSession(sessionId) {
      if (typeof sessionId !== 'string' || !UUID.test(sessionId)) throw new Error('Banksitzung ungültig.');
      return request('GET', `/sessions/${sessionId}`);
    },
    async closeSession(sessionId) {
      if (typeof sessionId !== 'string' || !UUID.test(sessionId)) throw new Error('Banksitzung ungültig.');
      return request('DELETE', `/sessions/${sessionId}`);
    },
    async getBalances(accountId) {
      if (typeof accountId !== 'string' || !SAFE_ID.test(accountId)) throw new Error('Bankkonto-Kennung ungültig.');
      return request('GET', `/accounts/${encodeURIComponent(accountId)}/balances`);
    },
    async getTransactions(accountId, { dateFrom, dateTo, continuationKey } = {}) {
      if (typeof accountId !== 'string' || !SAFE_ID.test(accountId)) throw new Error('Bankkonto-Kennung ungültig.');
      if (dateFrom !== undefined && !validDate(dateFrom)) throw new Error('Startdatum ungültig.');
      if (dateTo !== undefined && (!validDate(dateTo) || dateFrom === undefined || dateTo < dateFrom)) throw new Error('Enddatum ungültig.');
      if (continuationKey !== undefined && (typeof continuationKey !== 'string' || continuationKey.length < 1 || continuationKey.length > 2048 || /[\u0000-\u001f\u007f]/.test(continuationKey))) throw new Error('Fortsetzungskennung ungültig.');
      const query = new URLSearchParams();
      if (dateFrom) query.set('date_from', dateFrom);
      if (dateTo) query.set('date_to', dateTo);
      if (continuationKey) query.set('continuation_key', continuationKey);
      const suffix = query.size ? `?${query}` : '';
      return request('GET', `/accounts/${encodeURIComponent(accountId)}/transactions${suffix}`);
    },
  });
}

module.exports = { createEnableBankingClient };
