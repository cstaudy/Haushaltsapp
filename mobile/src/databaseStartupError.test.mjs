import test from 'node:test';
import assert from 'node:assert/strict';
import { describeDatabaseStartupError } from './databaseStartupError.mjs';

test('persistent SQLite backend failures explain the safe startup behavior in German', () => {
  for (const message of [
    'Backend does not support this operation',
    'Failed to initialize AccessHandlePoolVFS',
    'createSyncAccessHandle unavailable',
    'The operation failed for an unknown transient reason',
    'Die lokale Datenbank antwortet nicht. Prüfe im Browser die SQLite-Web-Header oder starte die App erneut.',
  ]) {
    const result = describeDatabaseStartupError(new Error(message));
    assert.match(result, /dauerhaften Gerätespeicher/);
    assert.match(result, /nicht durch einen leeren Ersatz/);
    assert.match(result, /Privates Surfen/);
    assert.match(result, /keine Daten gelöscht/);
    assert.doesNotMatch(result, /SQLite-Web-Header|temporären Speicher/);
  }
});

test('unrelated startup errors remain visible and empty errors get a safe fallback', () => {
  assert.equal(describeDatabaseStartupError(new Error('synthetic schema failure')), 'synthetic schema failure');
  assert.equal(describeDatabaseStartupError(null), 'Die App konnte lokal nicht gestartet werden.');
});
