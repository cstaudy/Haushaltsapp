'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-web-locks-two-tabs-manual.html'),'utf8');
test('two-tab Web Locks page uses isolated lock name and existing module',()=>{
 assert.match(page,/haushaltsapp-phase1-web-locks-two-tabs-v1/);
 assert.match(page,/src="\.\.\/backup-v4-lock\.js"/);
 assert.doesNotMatch(page,/indexedDB\.|indexedDB\.open|haushaltsapp-demo-v4-recovery/);
});
test('two-tab page includes hold, conflict, release and free scenarios',()=>{
 for(const id of ['hold','conflict','release','free']){
  assert.ok(page.includes('id="'+id+'"'));
  assert.ok(page.includes("getElementById('"+id+"')"));
 }
 assert.match(page,/durch anderen Tab gesperrt/);
 assert.match(page,/releaseHold\(\)/);
});
test('two-tab page has syntactically valid inline JavaScript',()=>{
 const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(Boolean);
 assert.equal(scripts.length,1);
 assert.doesNotThrow(()=>new vm.Script(scripts[0]));
});
