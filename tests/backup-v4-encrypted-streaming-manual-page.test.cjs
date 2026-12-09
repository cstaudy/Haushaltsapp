'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '../public-demo/tests/backup-v4-encrypted-streaming-manual.html'), 'utf8');
const manualModule = fs.readFileSync(path.join(__dirname, '../public-demo/tests/backup-v4-encrypted-streaming-manual.mjs'), 'utf8');

test('encrypted streaming manual page loads only local v4 modules', () => {
  for (const name of [
    'backup-v4-crypto.js', 'backup-v4-chunks.js', 'backup-v4-binary-manifest.js',
    'backup-v4-payload-stream-serializer.js', 'backup-v4-async-chunk-adapter.js', 'backup-v4-browser-export.js'
  ]) assert.match(page, new RegExp(`src="\\.\\./${name}"`));
  assert.match(page, /src="\.\/backup-v4-encrypted-streaming-manual\.mjs"/);
  assert.doesNotMatch(page, /https?:\/\//i);
  assert.doesNotMatch(manualModule, /https?:\/\//i);
  assert.match(manualModule, /createBrowserSha256Provider/);
  assert.match(manualModule, /BackupV4BrowserExport\.exportEncryptedBrowser/);
  assert.match(manualModule, /BackupV4BrowserExport\.verifyEncryptedBrowser/);
});

test('manual page has explicit result handling and no application storage or download access', () => {
  for (const status of ['PASS', 'FAIL', 'NOT_RUN']) assert.match(manualModule, new RegExp(`['"]${status}['"]`));
  assert.match(manualModule, /Erwartete Ablehnung blieb aus/);
  assert.match(manualModule, /Unerwarteter Ablehnungsgrund/);
  assert.doesNotMatch(manualModule, /\b(?:indexedDB|localStorage)\s*\./i);
  assert.doesNotMatch(manualModule, /\.download\s*=|createElement\(['"]a['"]\)/i);
  assert.match(page, /Kein Download, kein Restore/);
});

test('manual page covers positive and required negative cases', () => {
  for (const name of [
    'Erfolgreicher Export und bestehende Verifikation', 'Fehlender Hash-Provider', 'Falscher Hash-Provider',
    'Geänderte Bytes bei gleicher Größe', 'Geänderte Dateigröße', 'Fehlende Dokumentquelle',
    'Lesefehler', 'Abbruchsignal im bestehenden Async-Chunk-Vertrag', 'Manipulierter Ciphertext',
    'Falsche Containerbindung'
  ]) assert.match(manualModule, new RegExp(name));
});
