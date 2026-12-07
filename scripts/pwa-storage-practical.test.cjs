'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(__dirname, 'pwa-storage-practical-test.cjs'), 'utf8');
const reportPath = path.join(root, 'docs', 'ui-screenshots', 'current-pwa-storage-2026-12-07.json');

test('browser storage runner covers two tabs and fail-closed input limits', () => {
  assert.match(script, /webDocumentStore\.mjs/);
  assert.match(script, /newPage\(\)/);
  assert.match(script, /Promise\.all\(\[/);
  assert.match(script, /15 \* 1024 \* 1024 \+ 1/);
  assert.match(script, /outside\.pdf/);
  assert.match(script, /mkdtempSync/);
  assert.doesNotMatch(script, /indexedDB\.deleteDatabase|pm\s+clear|adb\s+shell|password|token\s*=/i);
});

test('browser storage evidence is versioned and synthetic', () => {
  assert.ok(fs.existsSync(reportPath), 'PWA-Speichernachweis fehlt');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.equal(report.schema, 'haushaltsapp.current-pwa-storage.v1');
  assert.match(report.commit, /^[0-9a-f]{7,40}$/i);
  assert.equal(report.fixture, 'synthetic-browser-documents-v1');
  assert.equal(report.browser, 'Microsoft Edge');
  assert.equal(report.tabs, 2);
  assert.equal(report.multiTabReadAfterWrite, true);
  assert.equal(report.concurrentWrites, true);
  assert.equal(report.oversizedFileRejected, true);
  assert.equal(report.invalidPathRejected, true);
  assert.deepEqual(report.browserErrors, []);
  assert.deepEqual(report.storedDocuments, ['1_1_receipt.png', '2_2_alpha.pdf', '3_3_beta.jpg']);
  assert.match(report.ios, /^NOT_RUN:/);
});
