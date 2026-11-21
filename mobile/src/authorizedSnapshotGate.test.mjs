import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAuthorizedSnapshot as validate,reconcileAuthorizedSelection as select} from './authorizedSnapshotGate.mjs';
const snapshot=()=>({snapshot_version:1,households:[{id:'A'},{id:'B'}],personal_entries:[{id:'private'}],shared_entries:[{household_id:'A',entries:[{id:'a'}]},{household_id:'B',entries:[{id:'b'}]}]});
test('complete authorized snapshot retains selected household only',()=>{
 const checked=validate(snapshot());assert.equal(checked.ok,true);
 assert.deepEqual(select('A',checked).entries,[{id:'a'}]);
});
test('revoked household disappears with entries; private data stays separate',()=>{
 const s=snapshot();s.households=s.households.filter(h=>h.id!=='A');s.shared_entries=s.shared_entries.filter(g=>g.household_id!=='A');
 const selected=select('A',validate(s));assert.equal(selected.revoked,true);assert.equal(selected.selectedId,null);assert.deepEqual(selected.entries,[]);
 assert.deepEqual(s.personal_entries,[{id:'private'}]);
});
test('rejects extra, duplicate, incomplete or invalid group mappings',()=>{
 const s=snapshot();
 assert.equal(validate({...s,shared_entries:[...s.shared_entries,{household_id:'X',entries:[]}]}).ok,false);
 assert.equal(validate({...s,shared_entries:[s.shared_entries[0],s.shared_entries[0]]}).ok,false);
 assert.equal(validate({...s,shared_entries:[s.shared_entries[0]]}).ok,false);
 assert.equal(validate({...s,households:[s.households[0],s.households[0]]}).ok,false);
 assert.equal(validate({...s,snapshot_version:2}).ok,false);
});
test('invalid snapshot never permits cached selection',()=>{
 assert.equal(select('A',validate(null)).revoked,true);
 assert.deepEqual(select('A',validate(null)).entries,[]);
});
