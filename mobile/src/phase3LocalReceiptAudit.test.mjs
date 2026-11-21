import test from 'node:test';
import assert from 'node:assert/strict';
import {auditLocalReceiptInventory as audit} from './phase3LocalReceiptAudit.mjs';
const a='1_1000_abcdef.pdf',b='1_1001_abcdef.png',other='2_1000_abcdef.pdf';
test('read-only inventory separates missing and unreferenced files',()=>{
 const result=audit({householdId:1,filenames:[a,b,other],documents:[{household_id:1,relative_path:a},{household_id:1,relative_path:'1_1002_abcdef.jpg'},{household_id:2,relative_path:other}]});
 assert.equal(result.files_found,2);assert.deepEqual(result.unreferenced,[b]);assert.deepEqual(result.missing,['1_1002_abcdef.jpg']);assert.equal(result.read_only,true);assert.ok(Object.isFrozen(result));
});
test('ignores invalid filenames and other households',()=>{
 const result=audit({householdId:1,filenames:['../../bad',other,'1_invalid.pdf'],documents:[{household_id:2,relative_path:other},{household_id:1,relative_path:'../escape'}]});
 assert.equal(result.files_found,0);assert.deepEqual(result.missing,[]);
});
test('rejects invalid inputs',()=>assert.throws(()=>audit({householdId:0,filenames:[],documents:[]}),/Ungültige/));

test('duplicate file names are counted once',()=>{
 const result=audit({householdId:1,filenames:[a,a,b],documents:[{household_id:1,relative_path:a},{household_id:1,relative_path:a}]});
 assert.equal(result.files_found,2);assert.equal(result.referenced_files,1);assert.deepEqual(result.unreferenced,[b]);
});
test('a referenced file absent from an empty directory is reported missing',()=>{
 const result=audit({householdId:1,filenames:[],documents:[{household_id:1,relative_path:a}]});
 assert.deepEqual(result.missing,[a]);assert.deepEqual(result.unreferenced,[]);
});

test('reports malformed and cross-household references separately',()=>{
 const result=audit({householdId:1,filenames:[a],documents:[
  {id:10,household_id:1,relative_path:'../escape.pdf'},
  {id:11,household_id:1,relative_path:other},
  {id:12,household_id:1,relative_path:a},
  {id:13,household_id:2,relative_path:'../../ignore'}
 ]});
 assert.deepEqual(result.invalid_references,[{id:10,path:'../escape.pdf'}]);
 assert.deepEqual(result.foreign_references,[{id:11,path:other}]);
 assert.equal(result.referenced_files,1);
 assert.ok(Object.isFrozen(result.invalid_references[0]));
});

test('counts documents with trusted-format hashes separately from legacy rows',()=>{
 const result=audit({householdId:1,filenames:[a,b],documents:[
  {household_id:1,relative_path:a,sha256:'a'.repeat(64)},
  {household_id:1,relative_path:b,sha256:null},
  {household_id:1,relative_path:b,sha256:'not-a-digest'},
  {household_id:2,relative_path:other,sha256:'b'.repeat(64)}
 ]});
 assert.equal(result.hashed_documents,1);
 assert.equal(result.unhashed_documents,2);
 assert.equal(result.referenced_files,2);
});
