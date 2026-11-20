'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const page=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-journal-manual.html'),'utf8');
test('journal browser page uses isolated database and actual module',()=>{
 assert.match(page,/haushaltsapp-phase1-journal-browser-test-v1/);
 assert.match(page,/src="\.\.\/backup-v4-journal\.js"/);
 assert.doesNotMatch(page,/haushaltsapp-demo-restore-journal-v1/);
});
test('journal browser page has six explicit controls and valid inline JavaScript',()=>{
 for(const id of ['save','reload','read','duplicate','clear','reuse']){
  assert.ok(page.includes('id="'+id+'"'));
  assert.ok(page.includes("getElementById('"+id+"')"));
 }
 const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(Boolean);
 assert.equal(scripts.length,1);
 assert.doesNotThrow(()=>new vm.Script(scripts[0]));
});
test('journal browser page verifies original after rejected duplicate save',()=>{
 assert.match(page,/e\?\.name==='ConstraintError'/);
 assert.match(page,/if\(!same\(await j\.read\(\),EXPECTED\)\)throw Error\('Originaljournal wurde überschrieben'\)/);
});
