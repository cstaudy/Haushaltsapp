'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createBankConnectionHttpRoutes } = require('./bank-connection-http');

const owner = '123e4567-e89b-42d3-a456-426614174010';
const connectionId = '123e4567-e89b-42d3-a456-426614174014';

function request({ method = 'GET', path = '/bank/connections', body = '', url = path } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = {};
  if (body !== undefined) process.nextTick(() => { if (body) req.emit('data', Buffer.from(body)); req.emit('end'); });
  return req;
}

function response() {
  return {
    headers: null,
    status: null,
    body: '',
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body = '') { this.body = body; },
  };
}

function fixture() {
  const calls = [];
  const service = {
    start: async id => { calls.push(['start', id]); return { url: 'https://bank.example/consent' }; },
    finish: async value => { calls.push(['finish', value]); return { connectionId }; },
    list: id => { calls.push(['list', id]); return [{ id: connectionId }]; },
    review: async (id, connection, period) => { calls.push(['review', id, connection, period]); return { drafts: [] }; },
    disconnect: async (id, connection, options) => { calls.push(['disconnect', id, connection, options]); return true; },
  };
  let authCalls = 0;
  const routes = createBankConnectionHttpRoutes({ service, authenticate: async () => { authCalls += 1; return owner; } });
  return { routes, calls, authCalls: () => authCalls };
}

async function call(routes, options) {
  const req = request(options);
  const res = response();
  const handled = await routes.handle({ req, res, method: options?.method || 'GET', path: options?.path || '/bank/connections' });
  return { handled, req, res };
}

test('bank routes are scoped and list only the authenticated owner connections', async () => {
  const f = fixture();
  const result = await call(f.routes, { path: '/bank/connections' });
  assert.equal(result.handled, true);
  assert.equal(result.res.status, 200);
  assert.deepEqual(JSON.parse(result.res.body), { connections: [{ id: connectionId }] });
  assert.deepEqual(f.calls, [['list', owner]]);
  assert.equal(result.res.headers['cache-control'], 'no-store, max-age=0');
});

test('only authenticated users can start consent and review a valid date range', async () => {
  const f = fixture();
  const start = await call(f.routes, { method: 'POST', path: '/bank/connections/authorization', body: '{}' });
  assert.equal(start.res.status, 200);
  const review = await call(f.routes, {
    method: 'POST', path: `/bank/connections/${connectionId}/review`,
    body: JSON.stringify({ dateFrom: '2027-01-01', dateTo: '2027-01-31' }),
  });
  assert.deepEqual(JSON.parse(review.res.body), { review: { drafts: [] }, requiresConfirmation: true });
  assert.deepEqual(f.calls[0], ['start', owner]);
  assert.deepEqual(f.calls[1], ['review', owner, connectionId, { dateFrom: '2027-01-01', dateTo: '2027-01-31' }]);
  assert.equal(f.authCalls(), 2);
});

test('callback consumes its one-time state without creating a session and disables caching/referrers', async () => {
  const f = fixture();
  const result = await call(f.routes, {
    method: 'GET', path: '/bank/callback',
    url: '/bank/callback?code=synthetic-code&state=synthetic-state',
  });
  assert.equal(result.res.status, 200);
  assert.equal(result.res.headers['cache-control'], 'no-store, max-age=0');
  assert.equal(result.res.headers['referrer-policy'], 'no-referrer');
  const nonce = result.res.headers['content-security-policy'].match(/script-src 'nonce-([^']+)'/)?.[1];
  assert.ok(nonce);
  assert.ok(result.res.body.includes(`<script nonce="${nonce}">history.replaceState(null,'','/bank/callback')</script>`));
  assert.doesNotMatch(result.res.body, /synthetic-code|synthetic-state/);
  assert.equal(result.res.body.includes('synthetic-code'), false);
  assert.deepEqual(f.calls, [['finish', { code: 'synthetic-code', state: 'synthetic-state' }]]);
  assert.equal(f.authCalls(), 0);
});

test('disconnect requires explicit confirmation and payment-shaped routes do not exist', async () => {
  const f = fixture();
  await assert.rejects(call(f.routes, {
    method: 'DELETE', path: `/bank/connections/${connectionId}`, body: '{}',
  }), /ausdrücklich bestätigt/);
  const disconnected = await call(f.routes, {
    method: 'DELETE', path: `/bank/connections/${connectionId}`, body: '{"confirmed":true}',
  });
  assert.equal(disconnected.res.status, 200);
  assert.equal(f.calls.some(call => call[0] === 'disconnect' && call[3]?.confirmed === true), true);
  await assert.rejects(call(f.routes, { method: 'POST', path: '/bank/payments', body: '{}' }), /Endpunkt nicht gefunden/);
});

test('invalid date, malformed JSON, and unrelated paths are rejected safely', async () => {
  const f = fixture();
  await assert.rejects(call(f.routes, {
    method: 'POST', path: `/bank/connections/${connectionId}/review`, body: '{"dateFrom":"2027-02-31","dateTo":"2027-03-01"}',
  }), /gültigen Umsatzzeitraum/);
  await assert.rejects(call(f.routes, { method: 'DELETE', path: `/bank/connections/${connectionId}`, body: '{' }), /Ungültiges JSON/);
  const unrelated = await call(f.routes, { path: '/profile' });
  assert.equal(unrelated.handled, false);
});
