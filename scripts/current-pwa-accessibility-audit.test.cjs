'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const report = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-30.json'),
  'utf8',
));
const darkReport = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../docs/ui-screenshots/current-complete-pwa-accessibility-audit-dark-2026-12-30.json'),
  'utf8',
));
const narrowReport = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../docs/ui-screenshots/current-complete-pwa-accessibility-audit-320x640-2026-12-30.json'),
  'utf8',
));
const narrowDarkReport = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../docs/ui-screenshots/current-complete-pwa-accessibility-audit-320x640-dark-2026-12-30.json'),
  'utf8',
));

test('aktueller PWA-Accessibility-Audit ist reproduzierbar dokumentiert', () => {
  assert.equal(report.schema, 'haushaltsapp.current-complete-pwa-accessibility-audit.v1');
  assert.equal(report.fixture, 'synthetic-demo-household-v1');
  assert.equal(report.viewport, '390x844');
  assert.ok(/^[0-9a-f]{7,40}$/.test(report.commit) || report.commit === 'working-tree');
  assert.equal(report.colorScheme, 'light');
  assert.equal(report.routes.length, 24);
  assert.ok(report.controls >= 450);
  assert.equal(report.unnamed, 0);
  assert.equal(report.focusFailures, 0);
  assert.equal(report.errors, 0);
  assert.equal(report.horizontalOverflows, 0);
  assert.equal(report.clippedControls, 0);
  assert.equal(report.smallTargets.length, 0);
  assert.match(report.ios, /^NOT_RUN:/);
  assert.equal(darkReport.colorScheme, 'dark');
  assert.equal(darkReport.routes.length, 24);
  assert.equal(darkReport.controls, report.controls);
  assert.equal(darkReport.unnamed, 0);
  assert.equal(darkReport.focusFailures, 0);
  assert.equal(darkReport.errors, 0);
  assert.equal(darkReport.horizontalOverflows, 0);
  assert.equal(darkReport.clippedControls, 0);
  assert.equal(darkReport.smallTargets.length, 0);
});

test('schmales Smartphone-Layout ist in Hell und Dunkel fehlerfrei', () => {
  for (const [mode, current] of [['light', narrowReport], ['dark', narrowDarkReport]]) {
    assert.equal(current.viewport, '320x640');
    assert.equal(current.colorScheme, mode);
    assert.equal(current.routes.length, 24);
    assert.ok(current.controls >= 450);
    assert.equal(current.unnamed, 0);
    assert.equal(current.focusFailures, 0);
    assert.equal(current.horizontalOverflows, 0);
    assert.equal(current.clippedControls, 0);
    assert.deepEqual(current.smallTargets, []);
    assert.equal(current.errors, 0);
    assert.match(current.ios, /^NOT_RUN:/);
  }
});

test('jede geprüfte PWA-Route hat einen fehlerfreien Accessibility-Zustand', () => {
  for (const route of report.routes) {
    assert.ok(route.controls > 0, `${route.label}: keine Controls geprüft`);
    assert.deepEqual(route.unnamed, [], `${route.label}: unbenannte Controls`);
    assert.deepEqual(route.focusFailures, [], `${route.label}: Fokusfehler`);
    assert.deepEqual(route.clippedControls, [], `${route.label}: abgeschnittene Controls`);
    assert.equal(route.horizontalOverflow.overflow, false, `${route.label}: horizontaler Überlauf`);
    assert.deepEqual(route.smallTargets, [], `${route.label}: Touch-Ziel unter 44×44 px`);
  }
});
