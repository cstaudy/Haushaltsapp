import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readCleanupAuditRows} from './phase3CleanupAuditRead.mjs';
import {CLEANUP_AUDIT_SELECT} from './phase3CleanupAuditQueries.mjs';

test('production async reader selects all three tables under SQLite query_only',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE local_cleanup_journal(id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT,removed_at TEXT,sha256 TEXT,document_name TEXT,mime_type TEXT,document_type TEXT,entry_id INTEGER,snapshot_complete INTEGER,state TEXT,created_at TEXT);CREATE TABLE local_document_retention(id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT,removed_at TEXT,document_name TEXT,mime_type TEXT,document_type TEXT,entry_id INTEGER,sha256 TEXT);CREATE TABLE local_documents(id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT);');
  db.exec('PRAGMA query_only=ON');
  const calls=[];
  const inventory=await readCleanupAuditRows({getAllAsync:async sql=>{calls.push(sql);return db.prepare(sql).all()}},1);
  assert.deepEqual(calls,Object.values(CLEANUP_AUDIT_SELECT));
  assert.deepEqual(inventory,{householdId:1,journal:[],retention:[],documents:[],read_only:true});
  assert.throws(()=>db.exec('INSERT INTO local_documents(household_id) VALUES(1)'),/readonly|read-only/i);
 }finally{db.close()}
});
test('invalid first result prevents subsequent queries',async()=>{
 const calls=[];
 await assert.rejects(readCleanupAuditRows({getAllAsync:async sql=>{calls.push(sql);return null}},1),/Journal/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal]);
});
test('invalid second result prevents document query',async()=>{
 const calls=[];
 await assert.rejects(readCleanupAuditRows({getAllAsync:async sql=>{calls.push(sql);return calls.length===1?[]:null}},1),/Aufbewahrung/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal,CLEANUP_AUDIT_SELECT.retention]);
});
test('invalid third result rejects inventory',async()=>{
 let calls=0;
 await assert.rejects(readCleanupAuditRows({getAllAsync:async()=>++calls===3?null:[]},1),/Dokumente/);
 assert.equal(calls,3);
});
test('invalid household and transaction reject without SQL',async()=>{
 await assert.rejects(readCleanupAuditRows({},1),/Transaktion/);
 await assert.rejects(readCleanupAuditRows({getAllAsync:async()=>[]},0),/Haushalt/);
});

test('malformed rows from any SELECT never become a read-only inventory',async()=>{
 const queries=Object.values(CLEANUP_AUDIT_SELECT);
 for(let i=0;i<queries.length;i++){
  for(const bad of [null,{},[],{household_id:0,relative_path:'1_1_abcdef.pdf'},
   {household_id:1,relative_path:''},{household_id:1,relative_path:null}]){
   const tx={getAllAsync:async sql=>sql===queries[i]?[bad]:[]};
   await assert.rejects(readCleanupAuditRows(tx,1),/Ungültige SQLite-Inventurzeile/);
  }
 }
});
test('valid row shapes preserve cross-household evidence',async()=>{
 const row={household_id:2,relative_path:'1_1000_abcdef.pdf'};
 const tx={getAllAsync:async()=>[{...row}]};
 const inventory=await readCleanupAuditRows(tx,1);
 assert.equal(inventory.read_only,true);
 assert.equal(inventory.journal[0].household_id,2);
 assert.equal(inventory.retention[0].household_id,2);
 assert.equal(inventory.documents[0].household_id,2);
});

test('malformed journal row prevents querying retention and documents',async()=>{
 const calls=[];
 const tx={getAllAsync:async sql=>{calls.push(sql);return [{household_id:1}]}};
 await assert.rejects(readCleanupAuditRows(tx,1),/Ungültige SQLite-Inventurzeile: Journal/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal]);
});
test('malformed retention row prevents querying documents',async()=>{
 const calls=[];
 const tx={getAllAsync:async sql=>{
  calls.push(sql);
  return sql===CLEANUP_AUDIT_SELECT.journal?[]:[{household_id:1,relative_path:null}];
 }};
 await assert.rejects(readCleanupAuditRows(tx,1),/Ungültige SQLite-Inventurzeile: Aufbewahrung/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal,CLEANUP_AUDIT_SELECT.retention]);
});
