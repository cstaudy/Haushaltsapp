'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createEnableBankingClient } = require('./enable-banking-client');

const appId = '123e4567-e89b-42d3-a456-426614174000';
const accountId = '123e4567-e89b-42d3-a456-426614174001';
const sessionId = '123e4567-e89b-42d3-a456-426614174002';
const authId = '123e4567-e89b-42d3-a456-426614174003';
const now = () => Date.parse('2027-01-05T12:00:00Z');

function fixture(fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({}) })) {
  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const calls = [];
  const client = createEnableBankingClient({
    appId,
    privateKeyPem: keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    redirectUrl: 'https://test.example/bank/callback',
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return fetchImpl(String(url), options);
    },
    now,
  });
  return { client, calls, publicKey: keys.publicKey };
}

function response(value, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => value };
}

test('signs short-lived Enable Banking JWTs with the configured RSA key', async () => {
  const { client, calls, publicKey } = fixture(async () => response({ aspsps: [] }));
  await client.listAspsps('DE');
  const header = calls[0].options.headers.authorization;
  assert.match(header, /^Bearer /);
  const parts = header.slice(7).split('.');
  assert.equal(parts.length, 3);
  const jwtHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  assert.deepEqual(jwtHeader, { typ: 'JWT', alg: 'RS256', kid: appId });
  assert.equal(payload.iss, 'enablebanking.com');
  assert.equal(payload.aud, 'api.enablebanking.com');
  assert.equal(payload.exp - payload.iat, 300);
  assert.equal(crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url')), true);
});

test('starts a personal AIS flow with balances and transactions only', async () => {
  const { client, calls } = fixture(async () => response({ url: `https://auth.enablebanking.com/ais/start?sessionid=${authId}`, authorization_id: authId }));
  const state = crypto.randomUUID();
  const result = await client.startAuthorization({
    bankName: 'Berliner Sparkasse',
    country: 'DE',
    state,
    validUntil: '2027-02-04T12:00:00Z',
  });
  const sent = JSON.parse(calls[0].options.body);
  assert.equal(calls[0].options.method, 'POST');
  assert.deepEqual(Object.keys(sent.access).sort(), ['balances', 'transactions', 'valid_until']);
  assert.equal(sent.access.balances, true);
  assert.equal(sent.access.transactions, true);
  assert.equal(sent.aspsp.name, 'Berliner Sparkasse');
  assert.equal(sent.psu_type, 'personal');
  assert.equal(sent.state, state);
  assert.equal(Object.hasOwn(sent, 'credentials'), false);
  assert.equal(JSON.stringify(sent).includes('payment'), false);
  assert.equal(result.authorizationId, authId);
  assert.equal(new URL(result.url).origin, 'https://auth.enablebanking.com');
  assert.equal(sent.redirect_url, 'https://test.example/bank/callback');
});

test('exposes only session, account balance and transaction operations; paginates safely', async () => {
  const { client, calls } = fixture(async () => response({ transactions: [] }));
  assert.deepEqual(Object.keys(client).sort(), ['authorizeSession', 'closeSession', 'getBalances', 'getSession', 'getTransactions', 'listAspsps', 'startAuthorization']);
  await client.authorizeSession('synthetic-code');
  await client.getSession(sessionId);
  await client.getBalances(accountId);
  await client.getTransactions(accountId, { dateFrom: '2027-01-01', dateTo: '2027-01-31', continuationKey: 'next-page' });
  await client.closeSession(sessionId);
  assert.deepEqual(calls.map(call => new URL(call.url).pathname), [
    '/sessions', `/sessions/${sessionId}`, `/accounts/${accountId}/balances`, `/accounts/${accountId}/transactions`, `/sessions/${sessionId}`,
  ]);
  const query = new URL(calls[3].url).searchParams;
  assert.equal(query.get('date_from'), '2027-01-01');
  assert.equal(query.get('date_to'), '2027-01-31');
  assert.equal(query.get('continuation_key'), 'next-page');
  assert.equal(calls.some(call => call.url.includes('/payments')), false);
  assert.equal(calls[4].options.method, 'DELETE');
});

test('fails closed on unsafe callbacks, unapproved auth URLs, expired dates and invalid IDs', async () => {
  const { client } = fixture(async () => response({ url: 'https://attacker.example/ais', authorization_id: authId }));
  const start = args => client.startAuthorization({ bankName: 'Berliner Sparkasse', state: crypto.randomUUID(), validUntil: '2027-02-04T12:00:00Z', ...args });
  await assert.rejects(start({ validUntil: '2027-01-05T11:00:00Z' }), /Gültigkeitsdauer/);
  await assert.rejects(start({}), /nicht freigegebene Autorisierungsadresse/);
  await assert.rejects(client.getSession('not-a-uuid'), /Banksitzung/);
  await assert.rejects(client.getTransactions(accountId, { dateTo: '2027-01-01' }), /Enddatum/);
});

test('requires a fixed HTTPS callback at client configuration time', () => {
  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const privateKeyPem = keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const base = { appId, privateKeyPem, fetchImpl: async () => response({}), now };
  assert.throws(() => createEnableBankingClient({ ...base, redirectUrl: 'http://test.example/callback' }), /feste HTTPS-Adresse/);
  assert.throws(() => createEnableBankingClient({ ...base, redirectUrl: 'https://test.example/callback?next=attacker' }), /feste HTTPS-Adresse/);
});

test('does not follow redirects and never returns provider response bodies in errors', async () => {
  const { client, calls } = fixture(async () => response({ detail: 'private bank response and secret body' }, 502));
  await assert.rejects(client.listAspsps(), error => {
    assert.match(error.message, /HTTP 502/);
    assert.equal(error.message.includes('private bank response'), false);
    assert.equal(error.message.includes('secret body'), false);
    return true;
  });
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[0].options.signal instanceof AbortSignal, true);
});
