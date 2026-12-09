'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-indexeddb-sink-manual.html'),'utf8');
const script=fs.readFileSync(path.join(__dirname,'../public-demo/tests/backup-v4-indexeddb-sink-manual.mjs'),'utf8');

test('IndexedDB-Sink-Harness lädt ausschließlich lokale v4-Module',()=>{
 assert.match(html,/src="\.\.\/backup-v4-crypto\.js"/);
 assert.match(html,/src="\.\.\/backup-v4-chunks\.js"/);
 assert.match(html,/src="\.\.\/backup-v4-indexeddb-encrypted-chunk-sink\.js"/);
 assert.match(html,/src="\.\/backup-v4-indexeddb-sink-manual\.mjs"/);
 assert.doesNotMatch(html,/https?:\/\//);
});
test('Harness verwendet nur das eigene Testdatenbankpräfix und schützt Löschung',()=>{
 assert.match(script,/haushaltsapp-phase1-idb-sink-edge-v1-/);
 assert.match(script,/isTestDbName\(candidate\)/);
 assert.match(script,/searchParams\.set\('db', dbName\)/);
 assert.match(script,/searchParams\.set\('pending', x\.id\)/);
 assert.match(script,/indexedDB\.deleteDatabase\(dbName\)/);
 assert.match(script,/onblocked = \(\) => reject/);
 assert.doesNotMatch(script,/haushaltsapp-demo-receipts-v1|haushaltsapp-demo-statement-docs-v1|haushaltsapp-demo-restore-journal/);
});
test('Harness unterscheidet Browserfälle von Simulationen und NOT_RUN',()=>{
 for(const label of ['Erfolgreiche Session','result\\(\\) vor complete','Async-Reader','AES-GCM','Cleanup','Zwei getrennte Sessions'])assert.match(script,new RegExp(label));
 assert.match(script,/Quota-\/Transaktionsfehler \(Simulation\)/);
 assert.match(script,/NOT_RUN/);
});
test('Harness-ESM ist syntaktisch gültig',()=>assert.doesNotThrow(()=>new vm.Script(script)));
