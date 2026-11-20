'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-binary-staging-manual.html'),'utf8');
test('manual staging browser check uses a separate test database',()=>{
 assert.match(html,/haushaltsapp-phase1-binary-staging-browser-test-v1/);
 assert.doesNotMatch(html,/haushaltsapp-demo-binary-staging-v2/);
 assert.doesNotMatch(html,/haushaltsapp-demo-receipts-v1/);
 assert.doesNotMatch(html,/haushaltsapp-demo-statement-docs-v1/);
});
test('manual page loads actual staging modules and script is syntactically valid',()=>{
 for(const name of ['backup-v4-binary-manifest.js','backup-v4-binary-staging-store.js','backup-v4-binary-staging.js']){
  assert.match(html,new RegExp('src="../'+name.replaceAll('.','\\.')+'"'));
 }
 const inline=[...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/g)].map(m=>m[1]).filter(s=>s.trim());
 assert.equal(inline.length,1);
 assert.doesNotThrow(()=>new vm.Script(inline[0],{filename:'manual-browser-test.js'}));
});
test('read, reload, corruption and cleanup controls are present',()=>{
 for(const id of ['stage','reload','read','corrupt','clean','result']){
  assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(html,new RegExp('getElementById\\(\''+id+'\'\\)'));
 }
 assert.match(html,/requireDocumentMetadata:true/);
 assert.match(html,/await coordinator\.stage/);
 assert.match(html,/await coordinator\.load/);
 assert.match(html,/await coordinator\.clear/);
 assert.match(html,/await coordinator\.discard/);
});
