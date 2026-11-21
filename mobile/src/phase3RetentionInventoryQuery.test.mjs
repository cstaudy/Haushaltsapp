import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ALL_RETENTION_PATHS_SQL} from './phase3RetentionInventoryQuery.mjs';
import {evaluateLocalFileRetention} from './phase3LocalFileRetention.mjs';
const path='1_1000_abcdef.pdf';
const now=Date.parse('2026-11-20T12:00:00Z');
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE local_document_retention(household_id INTEGER,relative_path TEXT,removed_at TEXT)');
 db.prepare('INSERT INTO local_document_retention VALUES(?,?,?)').run(1,path,'2026-10-01 12:00:00');
 return db;
}
function preview(db){return evaluateLocalFileRetention({householdId:1,filenames:[path],documents:[],retention:db.prepare(ALL_RETENTION_PATHS_SQL).all(),now})}
test('global SQLite retention inventory includes other households and blocks a path collision',()=>{
 const db=setup();try{
  assert.deepEqual(preview(db).eligible,[path]);
  db.prepare('INSERT INTO local_document_retention VALUES(?,?,?)').run(2,path,'2026-10-01 12:00:00');
  const report=preview(db);
  assert.deepEqual(report.eligible,[]);
  assert.deepEqual(report.blocked,[{path,reason:'duplicate_retention'}]);
 }finally{db.close()}
});
test('unrelated household retention row does not block local candidate',()=>{
 const db=setup();try{
  db.prepare('INSERT INTO local_document_retention VALUES(?,?,?)').run(2,'2_1000_abcdef.pdf','2026-10-01 12:00:00');
  assert.deepEqual(preview(db).eligible,[path]);
 }finally{db.close()}
});
