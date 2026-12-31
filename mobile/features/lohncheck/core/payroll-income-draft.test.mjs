import test from 'node:test';
import assert from 'node:assert/strict';
import {payrollIncomeDraft} from './payroll-income-draft.mjs';

test('confirmed payroll net becomes an editable private income draft',()=>{
 assert.deepEqual(payrollIncomeDraft({month:'2026-12',amountCents:234567,confirmed:true,bookedOn:'2026-12-31'}),{
  type:'income',financeScope:'private',amountCents:234567,date:'2026-12-31',month:'2026-12',
  description:'Nettoeinkommen laut LohnCheck · 2026-12',source:'confirmed-payroll-review'
 });
});

test('a selected bank statement deposit keeps its actual date and source label',()=>{
 const draft=payrollIncomeDraft({month:'2026-12',amountCents:234567,confirmed:true,bookedOn:'2026-12-29',source:'confirmed-bank-statement'});
 assert.equal(draft.date,'2026-12-29');
 assert.equal(draft.financeScope,'private');
 assert.equal(draft.description,'Bankeingang laut Kontoauszug · 2026-12');
});

test('payroll transfer rejects unconfirmed, missing, invalid, and zero net values',()=>{
 for(const input of [
  {month:'2026-12',amountCents:234567,confirmed:false,bookedOn:'2026-12-31'},
  {month:'2026-12',amountCents:null,confirmed:true,bookedOn:'2026-12-31'},
  {month:'2026-12',amountCents:0,confirmed:true,bookedOn:'2026-12-31'},
  {month:'2026-13',amountCents:234567,confirmed:true,bookedOn:'2026-12-31'},
  {month:'2026-12',amountCents:234567,confirmed:true,bookedOn:'2026-02-31'}
 ])assert.throws(()=>payrollIncomeDraft(input));
});
