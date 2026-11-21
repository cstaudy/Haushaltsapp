import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizePendingReplay as authorize} from './phase2ReplayAccessGate.mjs';
const snapshot=()=>({snapshot_version:1,households:[{id:'shared-A'}],shared_entries:[{household_id:'shared-A',entries:[]}],personal_entries:[]});
const shared=()=>({kind:'household',household_id:'shared-A',payload:{request_id:'test_request_1234567890'}});
test('allows only fresh snapshot with matching shared membership',()=>{
 assert.equal(authorize(snapshot(),[shared()]).allowed,true);
 assert.equal(authorize(snapshot(),[{kind:'personal',household_id:null}]).allowed,true);
});
test('revoked membership blocks replay and preserves caller queue',()=>{
 const queued=[shared()];
 const revoked={...snapshot(),households:[],shared_entries:[]};
 const before=JSON.stringify(queued);
 const result=authorize(revoked,queued);
 assert.equal(result.allowed,false);assert.equal(result.reason,'household_access_missing');
 assert.equal(JSON.stringify(queued),before);
});
test('one revoked household blocks whole mixed batch before any write',()=>{
 const queued=[{kind:'personal',household_id:null},shared()];
 assert.equal(authorize({...snapshot(),households:[],shared_entries:[]},queued).allowed,false);
});
test('rejects missing, duplicate and malformed server authorization',()=>{
 const valid=snapshot();
 for(const invalid of [null,{...valid,snapshot_version:2},{...valid,shared_entries:[]},
  {...valid,households:[...valid.households,...valid.households]},
  {...valid,shared_entries:[...valid.shared_entries,...valid.shared_entries]}])
  assert.equal(authorize(invalid,[shared()]).allowed,false);
});
test('unknown queued operation fails closed',()=>{
 assert.equal(authorize(snapshot(),[{kind:'unknown',household_id:'shared-A'}]).allowed,false);
});
