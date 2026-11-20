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
