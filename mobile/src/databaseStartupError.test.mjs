import test from 'node:test';
import assert from 'node:assert/strict';
import { describeDatabaseStartupError } from './databaseStartupError.mjs';

test('persistent SQLite backend failures explain the safe startup behavior in German', () => {
  for (const message of [
    'Backend does not support this operation',
    'Failed to initialize AccessHandlePoolVFS',
    'createSyncAccessHandle unavailable',
    'The operation failed for an unknown transient reason',
  ]) {
    const result = describeDatabaseStartupError(new Error(message));
    assert.match(result, /dauerhaften SQLite-Speicher/);
    assert.match(result, /keinen flüchtigen Ersatzspeicher/);
    assert.match(result, /keine Buchungen in einen temporären Speicher/);
  }
});

test('unrelated startup errors remain visible and empty errors get a safe fallback', () => {
  assert.equal(describeDatabaseStartupError(new Error('synthetic schema failure')), 'synthetic schema failure');
  assert.equal(describeDatabaseStartupError(null), 'Die App konnte lokal nicht gestartet werden.');
});
