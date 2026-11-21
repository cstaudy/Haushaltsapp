import test from 'node:test';
import assert from 'node:assert/strict';
import {isCurrentHouseholdRead,applyHouseholdRead} from './householdAsyncReadGate.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}};
test('delayed A result cannot overwrite B, nor a later A after A-B-A',async()=>{
 let generation=1,householdId='A',shown=null;
 const oldA={generation,householdId};
 const first=deferred();
 const running=first.promise.then(value=>applyHouseholdRead(oldA,{generation,householdId},v=>{shown=v},value));
 generation++;householdId='B';
 const b={generation,householdId};
 assert.equal(applyHouseholdRead(b,{generation,householdId},v=>{shown=v},'B current'),true);
 generation++;householdId='A';
 const newA={generation,householdId};
 assert.equal(applyHouseholdRead(newA,{generation,householdId},v=>{shown=v},'A new'),true);
 first.resolve('A stale');
 assert.equal(await running,false);
 assert.equal(shown,'A new');
});
test('out-of-order delayed B cannot replace newer A',async()=>{
 let generation=1,householdId='B',shown=null;
 const old={generation,householdId};
 const pending=deferred();
 const task=pending.promise.then(value=>applyHouseholdRead(old,{generation,householdId},v=>{shown=v},value));
 generation++;householdId='A';
 applyHouseholdRead({generation,householdId},{generation,householdId},v=>{shown=v},'A current');
 pending.resolve('B late');
 assert.equal(await task,false);
 assert.equal(shown,'A current');
});
test('rejects forged or incomplete read tokens',()=>{
 const current={generation:2,householdId:'A'};
 for(const request of [null,{}, {generation:2,householdId:'B'},{generation:1,householdId:'A'},{generation:'2',householdId:'A'}])
  assert.equal(isCurrentHouseholdRead(request,current),false);
 assert.equal(isCurrentHouseholdRead({generation:2,householdId:'A'},current),true);
});
test('never commits without callback or household',()=>{
 assert.equal(applyHouseholdRead({generation:1,householdId:'A'},{generation:1,householdId:'A'},null,10),false);
 assert.equal(applyHouseholdRead({generation:1,householdId:null},{generation:1,householdId:null},()=>{},10),false);
});
