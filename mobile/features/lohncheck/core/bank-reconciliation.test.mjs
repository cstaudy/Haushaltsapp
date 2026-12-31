import test from 'node:test';
import assert from 'node:assert/strict';
import {addBankReconciliation,emptyBankReconciliationHistory,validateBankReconciliationHistory} from './bank-reconciliation.mjs';
import {emptyState,normalizeState} from '../lib/store.mjs';

const transaction={date:'2026-12-15',description:'Gehalt · Synthetik GmbH',amountCents:234567,direction:'income',possibleDuplicate:false};

test('stores a confirmed bank-to-payroll comparison and returns the latest three in date order',()=>{
 let history=emptyBankReconciliationHistory();
 for(const [month,day,amount] of [['2026-10','15',220000],['2026-11','14',230000],['2026-12','15',234567]]){
  history=addBankReconciliation(history,{transaction:{...transaction,date:`${month}-${day}`,amountCents:amount},payrollMonth:month,reportedNetCents:amount,confirmed:true,checkedOn:'2026-12-31'});
 }
 assert.deepEqual(history.records.map(record=>record.payrollMonth),['2026-12','2026-11','2026-10']);
 assert.equal(history.records[0].exactMatch,true);
 assert.equal(history.records[0].description,'Gehalt · Synthetik GmbH');
});

test('requires a confirmed income, rejects duplicate or tampered records, and bounds retained history',()=>{
 assert.throws(()=>addBankReconciliation(emptyBankReconciliationHistory(),{transaction,payrollMonth:'2026-12',reportedNetCents:234567}),/zuerst ausdrücklich prüfen/);
 assert.throws(()=>addBankReconciliation(emptyBankReconciliationHistory(),{transaction:{...transaction,direction:'unknown'},payrollMonth:'2026-12',reportedNetCents:234567,confirmed:true}),/Zahlungseingang/);
 let history=addBankReconciliation(emptyBankReconciliationHistory(),{transaction,payrollMonth:'2026-12',reportedNetCents:234500,confirmed:true,checkedOn:'2026-12-31'});
 assert.equal(history.records[0].differenceCents,67);
 assert.throws(()=>addBankReconciliation(history,{transaction,payrollMonth:'2026-12',reportedNetCents:234500,confirmed:true,checkedOn:'2026-12-31'}),/bereits gespeichert/);
 assert.throws(()=>validateBankReconciliationHistory({...history,records:[{...history.records[0],differenceCents:0}]}),/Eintrag ungültig/);
 for(let index=0;index<40;index++){const month=`2026-${String(1+(index%12)).padStart(2,'0')}`;history=addBankReconciliation(history,{transaction:{...transaction,date:`${month}-${String(1+index%27).padStart(2,'0')}`,amountCents:234567+index,description:`synthetic ${index}`},payrollMonth:month,reportedNetCents:234567,confirmed:true,checkedOn:'2026-12-31'});}
 assert.equal(history.records.length,36);
});

test('upgrades old encrypted-state payloads without discarding existing fields',()=>{
 const current=emptyState();
 const legacy={...current,version:7};delete legacy.bankPayments;
 const upgraded=normalizeState(legacy);
 assert.equal(upgraded.version,8);
 assert.deepEqual(upgraded.bankPayments,emptyBankReconciliationHistory());
 assert.deepEqual(upgraded.schedule,current.schedule);
 assert.equal(normalizeState(upgraded).version,8);
});
