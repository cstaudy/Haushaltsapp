import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planPendingConflicts} from './phase2ConflictPlanner.mjs';

const snapshot=()=>({snapshot_version:1,households:[{id:'house-a',name:'A',role:'owner'}],personal_entries:[{id:'personal-a',amount_cents:100,booked_on:'2026-11-20',version:3}],shared_entries:[{household_id:'house-a',entries:[{id:'shared-a',amount_cents:200,booked_on:'2026-11-20',version:2,visibility:'shared',author_id:'user-a'},{id:'hidden-a',amount_cents:300,booked_on:'2026-11-20',version:1}]}]});
const request=(n,kind,entryId,expected,householdId='house-a')=>{
 const id='request_identifier_'+String(n).padStart(5,'0');
 return {id,kind,household_id:kind.startsWith('household')?householdId:null,payload:{request_id:id,entry_id:entryId,...(kind.endsWith('_delete')?{expected_version:expected}:{changes:{expected_version:expected,amount_cents:400}})}};
};
test('plans stale updates and deletes as conflicts, never rebases automatically',()=>{
 const s=snapshot(),before=structuredClone(s);
 const queue=[request(1,'personal_update','personal-a',2),request(2,'personal_delete','personal-a',3),request(3,'household_update','shared-a',1),request(4,'household_delete','shared-a',2),request(5,'household_update','hidden-a',1),request(6,'household_update','deleted-a',1),request(7,'household_update','shared-a',2,'house-b')];
 const result=planPendingConflicts(s,queue);
 assert.deepEqual(result.decisions.map(x=>x.status),['conflict','blocked','conflict','blocked','blocked','conflict','blocked']);
 assert.equal(result.conflicts,3);assert.equal(result.ready,0);assert.equal(result.blocked,4);
 assert.equal(result.decisions[0].remote_version,3);
 assert.deepEqual(s,before);
});
test('creation requires receipt confirmation; malformed and duplicate requests fail closed',()=>{
 const s=snapshot();
 const id='request_identifier_00009';
 assert.equal(planPendingConflicts(s,[{id,kind:'personal',household_id:null,payload:{request_id:id,amount_cents:100,booked_on:'2026-11-20'}}]).decisions[0].status,'receipt_required');
 assert.throws(()=>planPendingConflicts(s,[request(1,'personal_update','personal-a',3),request(1,'personal_update','personal-a',3)]),/doppelter/);
 assert.throws(()=>planPendingConflicts(s,[{...request(1,'personal_update','personal-a',3),payload:{request_id:'different'}}]),/Ungültiger/);
 assert.throws(()=>planPendingConflicts({...s,snapshot_version:99},[]),/Synchronisierungsformat/);
});

test('dependent changes on the same entry are blocked in queue order',()=>{
 const s=snapshot();
 const queue=[request(10,'personal_update','personal-a',3),request(11,'personal_delete','personal-a',3),request(12,'household_update','shared-a',2),request(13,'household_delete','shared-a',2),request(14,'personal_update','personal-a',3)];
 const result=planPendingConflicts(s,queue);
 assert.deepEqual(result.decisions.map(d=>d.status),['eligible','blocked','eligible','blocked','blocked']);
 assert.deepEqual(result.decisions.filter(d=>d.reason==='earlier_pending_change').length,3);
});

test('invalid first version still blocks a later mutation of the same entry',()=>{
 const queue=[request(20,'personal_update','personal-a',0),request(21,'personal_delete','personal-a',3),request(22,'personal_update','other-a',1)];
 const decisions=planPendingConflicts(snapshot(),queue).decisions;
 assert.deepEqual(decisions.map(d=>d.status),['blocked','blocked','conflict']);
 assert.equal(decisions[0].reason,'invalid_target_or_version');
 assert.equal(decisions[1].reason,'earlier_pending_change');
 assert.equal(decisions[2].reason,'entry_missing_or_deleted');
});
