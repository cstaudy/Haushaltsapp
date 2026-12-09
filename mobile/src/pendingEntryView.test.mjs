import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pendingDeleteEntryIds} from './pendingEntryView.mjs';

const deletion=(id,kind,household_id=null)=>({id,kind,household_id,payload:{request_id:id,entry_id:id+'-entry',expected_version:1}});

test('pending deletion projection keeps personal and household scopes separate',()=>{
 const queue=[deletion('personal','personal_delete'),deletion('house-a','household_delete','house-a'),deletion('house-b','household_delete','house-b')];
 assert.deepEqual([...pendingDeleteEntryIds(queue,'personal_delete',null)],['personal-entry']);
 assert.deepEqual([...pendingDeleteEntryIds(queue,'household_delete','house-a')],['house-a-entry']);
 assert.deepEqual([...pendingDeleteEntryIds(queue,'household_delete','house-b')],['house-b-entry']);
});

test('malformed or non-delete queue rows do not hide server entries',()=>{
 const queue=[
  {kind:'personal_update',household_id:null,payload:{entry_id:'updated'}},
  {kind:'personal_delete',household_id:'unexpected',payload:{entry_id:'wrong-scope'}},
  {kind:'household_delete',household_id:'house-a',payload:{}},
  null,
 ];
 assert.deepEqual([...pendingDeleteEntryIds(queue,'personal_delete',null)],[]);
 assert.deepEqual([...pendingDeleteEntryIds(queue,'household_delete','house-a')],[]);
 assert.deepEqual([...pendingDeleteEntryIds(queue,'unsupported',null)],[]);
});
