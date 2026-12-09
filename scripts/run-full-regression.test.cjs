'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('central regression runner is direct-process and redacts credential-shaped output',()=>{
  const source=fs.readFileSync(path.join(__dirname,'run-full-regression.cjs'),'utf8');
  assert.match(source,/spawnSync\(process\.execPath/);
  assert.match(source,/stdio:\['ignore','pipe','pipe'\]/);
  assert.match(source,/redact\(/);
  assert.doesNotMatch(source,/shell\s*:\s*true/);
  assert.match(source,/root-cjs/);
  assert.match(source,/mobile-esm/);
  assert.match(source,/backend/);
});
