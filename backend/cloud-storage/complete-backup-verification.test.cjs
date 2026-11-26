'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sql = fs.readFileSync(path.join(__dirname, '003-complete-backup-verification.sql'), 'utf8');
const example = fs.readFileSync(path.join(__dirname, 'runtime-verification-functions.sql.example'), 'utf8');

test('SQL completion independently hashes registered parts and locks the backup row', () => {
  assert.match(sql, /CREATE OR REPLACE FUNCTION cloud_storage\.backup_manifest_sha256/);
  assert.match(sql, /sha256\(convert_to\(coalesce\(string_agg/);
  assert.match(sql, /p\.part_index::text \|\| ':' \|\| f\.size_bytes::text/);
  assert.match(sql, /cloud_storage\.backup_manifest_sha256\(b\.id\) = p_manifest_sha256/);
  assert.match(sql, /backup_manifest_sha256_legacy/);
  assert.match(sql, /manifest_version = 1/);
  assert.match(sql, /manifest_version = 2/);
  assert.match(sql, /FOR UPDATE/);
});

test('SQL guards prevent mutations after completion and the example stays aligned', () => {
  for (const name of ['backup_sets_finalized_immutable', 'backup_parts_finalized_immutable', 'backup_files_finalized_immutable']) assert.match(sql, new RegExp(name));
  assert.match(sql, /completed backup is immutable/);
  assert.match(sql, /verified backup object is immutable/);
  assert.match(example, /backup_manifest_sha256/);
  assert.match(example, /manifest_version=1/);
});
