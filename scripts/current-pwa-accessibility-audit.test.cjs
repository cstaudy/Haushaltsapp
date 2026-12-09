'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const report = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../docs/ui-screenshots/current-pwa-accessibility-audit-2026-12-02.json'),
  'utf8',
));

test('aktueller PWA-Accessibility-Audit ist reproduzierbar dokumentiert', () => {
  assert.equal(report.schema, 'haushaltsapp.current-pwa-accessibility-audit.v1');
  assert.equal(report.fixture, 'synthetic-multimonth-household-v1');
  assert.equal(report.viewport, '390x844');
  assert.match(report.commit, /^[0-9a-f]{7,40}$/);
  assert.equal(report.routes.length, 6);
  assert.ok(report.controls >= 100);
  assert.equal(report.unnamed, 0);
  assert.equal(report.focusFailures, 0);
  assert.equal(report.errors, 0);
  assert.match(report.ios, /^NOT_RUN:/);
});

test('jede geprüfte PWA-Route hat einen fehlerfreien Accessibility-Zustand', () => {
  for (const route of report.routes) {
    assert.ok(route.controls > 0, `${route.label}: keine Controls geprüft`);
    assert.deepEqual(route.unnamed, [], `${route.label}: unbenannte Controls`);
    assert.deepEqual(route.focusFailures, [], `${route.label}: Fokusfehler`);
  }
});
