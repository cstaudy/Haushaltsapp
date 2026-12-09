import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateReadOnlySnapshot,buildReadOnlySyncPreview} from './readOnlySyncPreview.mjs';

const entry=(id,amount=1234)=>({id,amount_cents:amount,booked_on:'2026-11-20',version:1,visibility:'shared',author_id:'user-a'});
const sample=()=>({
 snapshot_version:1,
 households:[{id:'remote-alpha',name:'Haushalt',role:'member'}],
 personal_entries:[{id:'personal-a',amount_cents:100,booked_on:'2026-11-20',version:1,merchant:'Private'}],
 shared_entries:[{household_id:'remote-alpha',entries:[entry('shared-a'),{id:'hidden',amount_cents:900,booked_on:'2026-11-20',version:2}]}]
});
test('preview requires explicit integer-to-string household mapping and never mutates input',()=>{
 const snapshot=sample(),before=structuredClone(snapshot);
 const view=buildReadOnlySyncPreview(snapshot,17,'remote-alpha');
 assert.equal(view.mode,'read-only');
 assert.equal(view.local_household_id,17);
 assert.equal(view.remote_household_id,'remote-alpha');
 assert.equal(view.shared_entries.length,2);
 assert.deepEqual(snapshot,before);
 assert.throws(()=>buildReadOnlySyncPreview(snapshot,17,'Haushalt'),/nicht.*freigegeben/);
 assert.throws(()=>buildReadOnlySyncPreview(snapshot,'17','remote-alpha'),/Lokale/);
});
test('fail closed on unknown schema, unlisted household, duplicate groups and IDs',()=>{
 const s=sample();
 for(const change of [
  x=>{x.snapshot_version=2},
  x=>{x.shared_entries[0].household_id='foreign'},
  x=>{x.shared_entries.push(structuredClone(x.shared_entries[0]))},
  x=>{x.households.push(structuredClone(x.households[0]))},
  x=>{x.shared_entries[0].entries.push(entry('shared-a'))},
  x=>{x.personal_entries.push(structuredClone(x.personal_entries[0]))},
  x=>{x.shared_entries=[]},
  x=>{x.households[0].role='root'},
  x=>{x.shared_entries[0].entries[1].merchant='LEAK'},
  x=>{x.shared_entries[0].entries[0].version=0},
  x=>{x.personal_entries[0].amount_cents=1.5}
 ]){const candidate=structuredClone(s);change(candidate);assert.throws(()=>validateReadOnlySnapshot(candidate))}
});
test('valid owner and empty snapshot remain read-only',()=>{
 assert.deepEqual(validateReadOnlySnapshot({snapshot_version:1,households:[],personal_entries:[],shared_entries:[]}).households,[]);
 const s=sample();s.households[0].role='owner';s.shared_entries[0].entries[1]={...entry('hidden'),visibility:'private_shared_funds',merchant:'Owner detail'};
 assert.equal(buildReadOnlySyncPreview(s,1,'remote-alpha').shared_entries.length,2);
});
