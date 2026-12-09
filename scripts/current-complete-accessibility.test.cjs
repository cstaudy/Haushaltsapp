'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const reportPath = path.join(root, 'docs', 'ui-screenshots', 'current-complete-pwa-accessibility-audit-2026-12-09.json');
const expectedRoutes = [
  'overview', 'finances', 'capture', 'planning', 'more', 'shared', 'journal',
  'entry', 'budgets', 'savings', 'shopping', 'pets', 'subscriptions',
  'jointplan', 'modules', 'categories', 'documents', 'loans', 'setup',
  'settings', 'vehicles', 'family', 'home-modules',
];

test('complete current PWA accessibility audit covers every gallery route', () => {
  assert.ok(fs.existsSync(reportPath), 'vollständiger Accessibility-Bericht fehlt');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.equal(report.schema, 'haushaltsapp.current-complete-pwa-accessibility-audit.v1');
  assert.equal(report.fixture, 'synthetic-multimonth-household-v1');
  assert.match(report.commit, /^(?:[0-9a-f]{7,40}|working-tree)$/i);
  assert.equal(report.viewport, '390x844');
  assert.deepEqual(report.routes.map(route => route.label), expectedRoutes);
  assert.equal(report.routes.length, expectedRoutes.length);
  assert.ok(report.controls >= 500, `zu wenige geprüfte Controls: ${report.controls}`);
  assert.equal(report.unnamed, 0);
  assert.equal(report.focusFailures, 0);
  assert.equal(report.errors, 0);
  assert.ok(report.routes.every(route => route.unnamed.length === 0 && route.focusFailures.length === 0));
  assert.match(report.ios, /^NOT_RUN:/);
});
