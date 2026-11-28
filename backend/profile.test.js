'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'haushalt-profile-')), 'profile.sqlite');
const { server } = require('./server');

test('authenticated profile is isolated, editable and validated', async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, endpoint, payload, token) => {
    const response = await fetch(base + endpoint, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
    return { status: response.status, data: await response.json() };
  };
  try {
    const password = 'profile-test-password-123';
    assert.equal((await call('POST', '/auth/register', { email: 'profile-a@example.test', password })).status, 201);
    assert.equal((await call('POST', '/auth/register', { email: 'profile-b@example.test', password })).status, 201);
    const a = (await call('POST', '/auth/login', { email: 'profile-a@example.test', password })).data.token;
    const b = (await call('POST', '/auth/login', { email: 'profile-b@example.test', password })).data.token;
    assert.equal((await call('GET', '/profile', undefined, a)).data.display_name, '');
    assert.equal((await call('PATCH', '/profile', { display_name: 'Synthetische Person', locale: 'de-DE' }, a)).status, 200);
    assert.equal((await call('GET', '/profile', undefined, a)).data.display_name, 'Synthetische Person');
    assert.equal((await call('GET', '/profile', undefined, b)).data.display_name, '');
    assert.equal((await call('PATCH', '/profile', { display_name: 'x'.repeat(81) }, a)).status, 400);
    assert.equal((await call('PATCH', '/profile', { locale: 'fr-FR' }, a)).status, 400);
    assert.equal((await call('GET', '/profile')).status, 401);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
