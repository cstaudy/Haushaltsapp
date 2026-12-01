'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Browser-Zwei-Nutzer-Runner nutzt echten isolierten Testtransport', () => {
  const runner = read('scripts/browser-two-user-ui-test.cjs');
  assert.match(runner, /DB_PATH:\s*':memory:'/);
  assert.match(runner, /MOBILE_TWO_USER_UI_TEST:\s*'1'/);
  assert.match(runner, /x-haushaltsapp-cloud-test/);
  assert.match(runner, /\/test\/login/);
  assert.match(runner, /setOffline\(true\)/);
  assert.match(runner, /status, 409/);
  assert.match(runner, /status, 403/);
  assert.match(runner, /syncOutbox/);
  assert.match(runner, /delete-sync/);
  assert.match(runner, /private-data-protection/);
  assert.match(runner, /shared-planning-sync/);
  assert.match(runner, /joint-plan/);
  assert.match(runner, /method:'PUT'/);
  assert.doesNotMatch(runner, /(?:window\.)?localStorage\s*\./);
  assert.doesNotMatch(runner, /static browser fixture/i);
});

test('Browser-Testtransport ist serverseitig auf den synthetischen Loopback-Modus begrenzt', () => {
  const server = read('backend/server.js');
  assert.match(server, /twoUserUiTestEnabled=process\.env\.MOBILE_TWO_USER_UI_TEST==='1'/);
  assert.match(server, /loopbackHosts\.has\(bindHost\)/);
  assert.match(server, /if\(twoUserUiTestEnabled\)allowedHeaders\.push\('x-haushaltsapp-cloud-test'\)/);
  assert.match(server, /cloudUiTestRequest\(req\)/);
});
