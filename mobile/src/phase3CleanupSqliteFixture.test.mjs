import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {CLEANUP_AUDIT_SELECT} from './phase3CleanupAuditQueries.mjs';
import {readCleanupAuditRows} from './phase3CleanupAuditRead.mjs';
import {auditCleanupInventory} from './phase3CleanupJournalAudit.mjs';
import {isCleanupAuditStillCurrent} from './phase3CleanupAuditRecheck.mjs';

// Node SQLite fixture, not Expo SQLite: exercise real SQL rows, then the
// production read-only audit and post-hash decision contracts.
const path='1_1000_abcdef.pdf';
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE local_cleanup_journal(
  id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT,removed_at TEXT,
  sha256 TEXT,document_name TEXT,mime_type TEXT,document_type TEXT,entry_id INTEGER,
  snapshot_complete INTEGER,state TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE local_document_retention(
  id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT,removed_at TEXT,
  document_name TEXT,mime_type TEXT,document_type TEXT,entry_id INTEGER,sha256 TEXT);
 CREATE TABLE local_documents(id INTEGER PRIMARY KEY,household_id INTEGER,relative_path TEXT);`);
 const values=[1,path,'2026-10-01 00:00:00','a'.repeat(64),'Bon','application/pdf','receipt',null];
 db.prepare('INSERT INTO local_cleanup_journal(household_id,relative_path,removed_at,sha256,document_name,mime_type,document_type,entry_id,snapshot_complete,state) VALUES(?,?,?,?,?,?,?,?,1,\'planned\')').run(...values);
 db.prepare('INSERT INTO local_document_retention(household_id,relative_path,removed_at,sha256,document_name,mime_type,document_type,entry_id) VALUES(?,?,?,?,?,?,?,?)').run(...values);
 return db;
}
function read(db){
 return {read_only:true,householdId:1,
  journal:db.prepare(CLEANUP_AUDIT_SELECT.journal).all(),
  retention:db.prepare(CLEANUP_AUDIT_SELECT.retention).all(),
  documents:db.prepare(CLEANUP_AUDIT_SELECT.documents).all()};
}
function check(db,mutate,originalNames=[path],quarantineNames=[]){
 const before=read(db),beforeDecision=auditCleanupInventory(before,{originalNames:[path],quarantineNames:[]})[0];
 mutate(db);
 const after=read(db);
 const afterDecisions=auditCleanupInventory(after,{originalNames,quarantineNames});
 return {beforeDecision,afterDecisions,verified:isCleanupAuditStillCurrent({
  beforeEntry:before.journal[0],afterInventory:after,beforeDecision,afterDecisions})};
}
test('SQLite fixture unchanged original remains read-only verifiable',()=>{
 const db=fixture();try{assert.equal(check(db,()=>{}).verified,true)}finally{db.close()}
});
test('SQLite active document reference invalidates earlier decision',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('INSERT INTO local_documents(household_id,relative_path) VALUES(?,?)').run(1,path));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'active_reference');
 }finally{db.close()}
});
test('SQLite retention mutation invalidates earlier decision',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_document_retention SET document_name=?').run('Changed'));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'changed_retention');
 }finally{db.close()}
});
test('SQLite cross-household journal collision invalidates earlier decision',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('INSERT INTO local_cleanup_journal(household_id,relative_path) VALUES(?,?)').run(2,path));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'duplicate_journal');
 }finally{db.close()}
});
test('SQLite purged state is never accepted as a verified file',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_cleanup_journal SET state=?').run('purged'),[],[]);
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'purge_not_independently_verified');
 }finally{db.close()}
});

test('SQLite legacy incomplete snapshot fails closed',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_cleanup_journal SET snapshot_complete=0').run());
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'incomplete_snapshot');
 }finally{db.close()}
});
test('SQLite conflicting retention owner fails closed',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('INSERT INTO local_document_retention(household_id,relative_path) VALUES(?,?)').run(2,path));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'changed_retention');
 }finally{db.close()}
});

test('SQLite inventory SELECTs do not mutate database rows',()=>{
 const db=fixture();try{
  const before=db.prepare('SELECT total_changes() AS count').get().count;
  const first=read(db),second=read(db);
  const after=db.prepare('SELECT total_changes() AS count').get().count;
  assert.deepEqual(second,first);
  assert.equal(after,before);
  assert.equal(auditCleanupInventory(first,{originalNames:[path],quarantineNames:[]})[0].action,'keep_original');
 }finally{db.close()}
});
test('SQLite journal metadata mutation invalidates post-hash recheck',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_cleanup_journal SET sha256=?').run('b'.repeat(64)));
  assert.equal(result.verified,false);
 }finally{db.close()}
});
test('SQLite wrong household reference still blocks cleanup',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('INSERT INTO local_documents(household_id,relative_path) VALUES(?,?)').run(2,path));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'active_reference');
 }finally{db.close()}
});

test('SQLite replacement journal row with unchanged snapshot fails identity recheck',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_cleanup_journal SET id=? WHERE id=?').run(2,1));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].action,'keep_original');
 }finally{db.close()}
});

test('SQLite journal creation timestamp mutation invalidates recheck',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('UPDATE local_cleanup_journal SET created_at=?').run('2026-11-21 00:00:00'));
  assert.equal(result.verified,false);
 }finally{db.close()}
});

test('SQLite journal deletion during hash verification fails closed',()=>{
 const db=fixture();try{
  const result=check(db,d=>d.prepare('DELETE FROM local_cleanup_journal WHERE id=?').run(1));
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions.length,0);
 }finally{db.close()}
});
test('SQLite unexpected second original copy fails closed',()=>{
 const db=fixture();try{
  const result=check(db,()=>{},[path,path],[]);
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'ambiguous_inventory');
 }finally{db.close()}
});
test('SQLite quarantine appearance alongside original fails closed',()=>{
 const db=fixture();try{
  const result=check(db,()=>{},[path],[path]);
  assert.equal(result.verified,false);
  assert.equal(result.afterDecisions[0].reason,'duplicate_copies');
 }finally{db.close()}
});

test('async Expo-compatible inventory reader matches real SQLite rows',async()=>{
 const db=fixture();try{
  const queries=[];
  const tx={getAllAsync:async sql=>{queries.push(sql);return db.prepare(sql).all()}};
  const actual=await readCleanupAuditRows(tx,1);
  assert.deepEqual(actual,read(db));
  assert.deepEqual(queries,[CLEANUP_AUDIT_SELECT.journal,CLEANUP_AUDIT_SELECT.retention,CLEANUP_AUDIT_SELECT.documents]);
 }finally{db.close()}
});
test('async inventory reader fails closed on invalid transaction results',async()=>{
 await assert.rejects(readCleanupAuditRows({getAllAsync:async()=>null},1),/Unvollständige/);
 await assert.rejects(readCleanupAuditRows({},1),/Transaktion/);
 await assert.rejects(readCleanupAuditRows({getAllAsync:async()=>[]},0),/Haushalt/);
});

test('async inventory reader propagates failed second SELECT without partial inventory',async()=>{
 const db=fixture();try{
  let count=0;
  const tx={getAllAsync:async sql=>{
   count++;
   if(count===2)throw Error('SQLite read interrupted');
   return db.prepare(sql).all();
  }};
  await assert.rejects(readCleanupAuditRows(tx,1),/SQLite read interrupted/);
  assert.equal(count,2);
 }finally{db.close()}
});

test('async inventory reader stops immediately after invalid journal rows',async()=>{
 const calls=[];
 const tx={getAllAsync:async sql=>{calls.push(sql);return null}};
 await assert.rejects(readCleanupAuditRows(tx,1),/Journal/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal]);
});
test('async inventory reader does not query documents after invalid retention rows',async()=>{
 const calls=[];
 const tx={getAllAsync:async sql=>{calls.push(sql);return calls.length===1?[]:null}};
 await assert.rejects(readCleanupAuditRows(tx,1),/Aufbewahrung/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal,CLEANUP_AUDIT_SELECT.retention]);
});
test('async inventory reader rejects invalid document rows after all three queries',async()=>{
 const calls=[];
 const tx={getAllAsync:async sql=>{calls.push(sql);return calls.length===3?null:[]}};
 await assert.rejects(readCleanupAuditRows(tx,1),/Dokumente/);
 assert.deepEqual(calls,[CLEANUP_AUDIT_SELECT.journal,CLEANUP_AUDIT_SELECT.retention,CLEANUP_AUDIT_SELECT.documents]);
});

test('async inventory reader works under SQLite query_only guard',async()=>{
 const db=fixture();try{
  db.exec('PRAGMA query_only=ON');
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  const before=db.prepare('SELECT total_changes() AS count').get().count;
  const inventory=await readCleanupAuditRows(tx,1);
  assert.equal(inventory.journal.length,1);
  assert.equal(inventory.retention.length,1);
  assert.equal(inventory.documents.length,0);
  assert.equal(db.prepare('SELECT total_changes() AS count').get().count,before);
  assert.throws(()=>db.prepare('DELETE FROM local_cleanup_journal').run(),/readonly|read-only/i);
 }finally{db.close()}
});
test('async inventory reader rejects SQL errors instead of returning partial data',async()=>{
 const db=fixture();try{
  db.exec('DROP TABLE local_document_retention');
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  await assert.rejects(readCleanupAuditRows(tx,1),/no such table/i);
 }finally{db.close()}
});

test('async production reader and audit classify actual SQLite rows without writes',async()=>{
 const db=fixture();try{
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  const before=db.prepare('SELECT total_changes() AS n').get().n;
  const inventory=await readCleanupAuditRows(tx,1);
  const decisions=auditCleanupInventory(inventory,{originalNames:[path],quarantineNames:[]});
  assert.equal(decisions.length,1);
  assert.deepEqual(decisions[0],{path,action:'keep_original',reason:'move_not_started'});
  assert.equal(db.prepare('SELECT total_changes() AS n').get().n,before);
 }finally{db.close()}
});
test('async production reader preserves cross-household active references in audit',async()=>{
 const db=fixture();try{
  db.prepare('INSERT INTO local_documents(household_id,relative_path) VALUES(?,?)').run(2,path);
  const inventory=await readCleanupAuditRows({getAllAsync:async sql=>db.prepare(sql).all()},1);
  const decisions=auditCleanupInventory(inventory,{originalNames:[path],quarantineNames:[]});
  assert.equal(decisions[0].action,'keep_original');
  assert.equal(decisions[0].reason,'active_reference');
 }finally{db.close()}
});

test('async SQLite reread detects retention mutation before post-hash acceptance',async()=>{
 const db=fixture();try{
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  const before=await readCleanupAuditRows(tx,1);
  const beforeDecision=auditCleanupInventory(before,{originalNames:[path],quarantineNames:[]})[0];
  assert.equal(beforeDecision.action,'keep_original');
  db.prepare('UPDATE local_document_retention SET document_name=?').run('Changed during verification');
  const after=await readCleanupAuditRows(tx,1);
  const afterDecisions=auditCleanupInventory(after,{originalNames:[path],quarantineNames:[]});
  assert.equal(afterDecisions[0].reason,'changed_retention');
  assert.equal(isCleanupAuditStillCurrent({beforeEntry:before.journal[0],afterInventory:after,beforeDecision,afterDecisions}),false);
 }finally{db.close()}
});

test('async SQLite reread rejects replaced journal identity even when audit action matches',async()=>{
 const db=fixture();try{
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  const before=await readCleanupAuditRows(tx,1);
  const beforeDecision=auditCleanupInventory(before,{originalNames:[path],quarantineNames:[]})[0];
  db.prepare('UPDATE local_cleanup_journal SET id=? WHERE id=?').run(2,1);
  const after=await readCleanupAuditRows(tx,1);
  const afterDecisions=auditCleanupInventory(after,{originalNames:[path],quarantineNames:[]});
  assert.deepEqual(afterDecisions[0],beforeDecision);
  assert.equal(isCleanupAuditStillCurrent({beforeEntry:before.journal[0],afterInventory:after,beforeDecision,afterDecisions}),false);
 }finally{db.close()}
});
test('async SQLite reread rejects new cross-household journal collision',async()=>{
 const db=fixture();try{
  const tx={getAllAsync:async sql=>db.prepare(sql).all()};
  const before=await readCleanupAuditRows(tx,1);
  const beforeDecision=auditCleanupInventory(before,{originalNames:[path],quarantineNames:[]})[0];
  db.prepare('INSERT INTO local_cleanup_journal(household_id,relative_path) VALUES(?,?)').run(2,path);
  const after=await readCleanupAuditRows(tx,1);
  const afterDecisions=auditCleanupInventory(after,{originalNames:[path],quarantineNames:[]});
  assert.equal(afterDecisions[0].reason,'duplicate_journal');
  assert.equal(isCleanupAuditStillCurrent({beforeEntry:before.journal[0],afterInventory:after,beforeDecision,afterDecisions}),false);
 }finally{db.close()}
});
