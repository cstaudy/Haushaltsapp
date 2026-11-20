'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-crash-recovery-manual.html'),'utf8');
test('simulated crash page uses isolated test databases',()=>{
 assert.match(html,/haushaltsapp-phase1-crash-state-v1/);
 assert.match(html,/haushaltsapp-phase1-crash-journal-v1/);
 assert.doesNotMatch(html,/haushaltsapp-demo-restore-journal-v1/);
});
test('simulated crash page loads existing recovery, journal and startup gate modules',()=>{
 for(const name of ['backup-v4-journal.js','backup-v4-recovery.js','backup-v4-startup-gate.js'])
  assert.ok(html.includes('src="../'+name+'"'));
 const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(Boolean);
 assert.equal(inline.length,1);
 assert.doesNotThrow(()=>new vm.Script(inline[0]));
});
test('crash recovery page checks pending journal, startup barrier and restored data',()=>{
 for(const id of ['prepare','reload','recover','failure','cleanup'])
  assert.ok(html.includes('id="'+id+'"')&&html.includes("getElementById('"+id+"')"));
 assert.match(html,/await j\.save\(\{version:1,status:'pending',snapshots\}\)/);
 assert.match(html,/gate\.assertReady\(\)/);
 assert.match(html,/await gate\.start\(\)/);
 assert.match(html,/outcome\?\.recovery\?\.recovered!==true/);
 assert.match(html,/await j\.read\(\)!==null/);
});

test('failed recovery leaves journal and gate blocked until retry succeeds',()=>{
 assert.match(html,/failing\.photos\.replace=async value/);
 assert.match(html,/gate\.status\(\)\.state!=='blocked'/);
 assert.match(html,/Journal trotz fehlgeschlagener Rücksetzung gelöscht/);
 assert.match(html,/const outcome=await gate\.start\(\)/);
 assert.match(html,/Retry hat Daten nicht wiederhergestellt/);
});

test('crash recovery browser page holds isolated Web Lock for both recovery paths',()=>{
 assert.match(html,/src="\.\.\/backup-v4-lock\.js"/);
 assert.match(html,/haushaltsapp-phase1-crash-recovery-lock-v1/);
 assert.match(html,/function recoveryLock\(\)\{return BackupV4Lock\.create\(\{locks:navigator\.locks,name:LOCK_NAME\}\)\}/);
 assert.match(html,/BackupV4Recovery\.recover\(\{adapters:adapters\(\),journal:j,lock:recoveryLock\(\)\}\)/);
 assert.match(html,/BackupV4Recovery\.recover\(\{adapters:failing,journal:j,lock:recoveryLock\(\)\}\)/);
});

test('crash test preparation and cleanup use same exclusive lock as recovery',()=>{
 assert.match(html,/getElementById\('prepare'\)\.onclick=\(\)=>run\('Simulierter Abbruch vorbereitet',\(\)=>recoveryLock\(\)\.run\(async\(\)=>\{/);
 assert.match(html,/getElementById\('cleanup'\)\.onclick=\(\)=>run\('Isolierte Testdaten gelöscht',\(\)=>recoveryLock\(\)\.run\(async\(\)=>\{/);
});
