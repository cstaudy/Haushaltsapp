import test from 'node:test';
import assert from 'node:assert/strict';
import {privateIncomeDraft} from './core/household-income-draft.mjs';

test('prepares only a confirmed positive private net income draft',()=>{
 assert.deepEqual(privateIncomeDraft({month:'2026-12',reportedNetCents:234567,confirmed:true}),{entryType:'income',amountCents:234567,description:'Netto aus LohnCheck · 2026-12',entryScope:'private',financeScope:'private',month:'2026-12'});
});

test('refuses unconfirmed, missing, zero, negative and invalid-month income values',()=>{
 for(const input of [
  {month:'2026-12',reportedNetCents:234567,confirmed:false},
  {month:'2026-12',reportedNetCents:null,confirmed:true},
  {month:'2026-12',reportedNetCents:0,confirmed:true},
  {month:'2026-12',reportedNetCents:-1,confirmed:true},
  {month:'2026-13',reportedNetCents:234567,confirmed:true}
 ])assert.throws(()=>privateIncomeDraft(input));
});
