import test from 'node:test';
import assert from 'node:assert/strict';
import {sameRetentionSnapshot} from './phase3RetentionSnapshot.mjs';

const base=()=>({household_id:1,relative_path:'1_1000_abcdef.pdf',removed_at:'2026-10-01 00:00:00',sha256:'a'.repeat(64),mime_type:'application/pdf',document_name:'Beleg',document_type:'receipt',entry_id:42});

test('identical complete snapshots match',()=>assert.equal(sameRetentionSnapshot(base(),{...base()}),true));
test('each critical field invalidates a changed snapshot',()=>{
 for(const key of Object.keys(base())){
  const changed={...base(),[key]:key==='entry_id'?null:'changed'};
  assert.equal(sameRetentionSnapshot(base(),changed),false,key);
 }
});
test('missing and malformed snapshots are rejected',()=>{
 assert.equal(sameRetentionSnapshot(null,base()),false);
 assert.equal(sameRetentionSnapshot(base(),{}),false);
 const incomplete=base();delete incomplete.sha256;
 assert.equal(sameRetentionSnapshot(incomplete,base()),false);
});
test('null SHA-256 is accepted when unchanged',()=>{
 const first={...base(),sha256:null};
 assert.equal(sameRetentionSnapshot(first,{...first}),true);
});
