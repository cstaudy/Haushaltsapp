import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSharedExpense,sharedExpenseSummary} from './sharedFinanceRules.mjs';
const members=[{id:1},{id:2}];
const entries=[{id:'a',amount_cents:6000,booked_on:'2026-11-01',author_id:1,payer_id:1,visibility:'shared',approvals:[1,2]},{id:'b',amount_cents:4000,booked_on:'2026-11-02',author_id:2,payer_id:2,visibility:'shared',approvals:[1,2]}];
test('shared summary keeps entries separate and groups by payer',()=>assert.deepEqual(sharedExpenseSummary(entries,members),{total_cents:10000,count:2,by_payer:{1:6000,2:4000},split:'none'}));
test('pending approval is excluded from confirmed totals',()=>assert.equal(sharedExpenseSummary([{...entries[0],approvals:[1]}],members).total_cents,0));
test('fixed split reports balances without creating debts',()=>{const r=sharedExpenseSummary(entries,members,{split:'fixed_percent',shares:{1:50,2:50}});assert.deepEqual(r.target_cents,{1:5000,2:5000});assert.deepEqual(r.balance_cents,{1:1000,2:-1000})});
test('rejects foreign payer, invalid split and invalid approval',()=>{assert.throws(()=>validateSharedExpense({...entries[0],payer_id:9},members),/Zahler/);assert.throws(()=>validateSharedExpense({...entries[0],approvals:[1,9]},members),/Freigaben/);assert.throws(()=>sharedExpenseSummary(entries,members,{split:'fixed_percent',shares:{1:30,2:30}}),/100/)});
test('never mutates entries or members',()=>{const before=JSON.stringify({entries,members});sharedExpenseSummary(entries,members,{split:'fixed_percent',shares:{1:50,2:50}});assert.equal(JSON.stringify({entries,members}),before)});

