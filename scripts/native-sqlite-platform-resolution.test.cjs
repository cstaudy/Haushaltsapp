'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const mobile = path.resolve(__dirname, '..', 'mobile');
const read = relative => fs.readFileSync(path.join(mobile, relative), 'utf8');

test('SQLite IndexedDB test bridge resolves only to the web implementation on web', () => {
  for (const relative of ['src/database.js', 'src/pendingSync.js']) {
    assert.match(read(relative), /import\(['"]\.\/safariIndexedDbSqlite['"]\)/, `${relative} must use platform resolution`);
    assert.doesNotMatch(read(relative), /safariIndexedDbSqlite\.mjs/, `${relative} must not bypass platform resolution`);
  }
  const web = read('src/safariIndexedDbSqlite.web.js');
  assert.match(web, /from ['"]sql\.js['"]/);
  assert.match(web, /createIndexedDbSqliteAdapter/);
});

test('native SQLite bridge cannot bundle sql.js or Node standard library imports', () => {
  const native = read('src/safariIndexedDbSqlite.native.js');
  assert.match(native, /openSafariIndexedDbSqlite/);
  assert.match(native, /preserveExpoSqliteInSafariIndexedDb/);
  assert.doesNotMatch(native, /sql\.js|node:(?:fs|path|crypto)/);
});
