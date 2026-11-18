'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {monthlyShare,nextDue,frequency,expectedInMonth}=require('../public-demo/fixed-schedule.js');
test('Monatlicher Plananteil für verschiedene Intervalle',()=>{
 assert.equal(monthlyShare(4999,'monthly'),4999);
 assert.equal(monthlyShare(12000,'quarterly'),4000);
 assert.equal(monthlyShare(12000,'yearly'),1000);
 assert.equal(frequency(undefined),'monthly');
});
test('Nächste Fälligkeit berücksichtigt Jahreswechsel und Monatsende',()=>{
 assert.deepEqual(nextDue({startMonth:'2026-11',paymentFrequency:'quarterly',dueDay:31},'2027-01'),{date:'2027-02-28',estimated:true,frequency:'quarterly'});
 assert.deepEqual(nextDue({startMonth:'2026-11',paymentFrequency:'yearly',dueDay:15},'2027-01'),{date:'2027-11-15',estimated:true,frequency:'yearly'});
});
test('Abgelaufene Verträge und fehlende Tage ergeben keinen Termin',()=>{
 assert.equal(nextDue({startMonth:'2026-01',endMonth:'2026-12',paymentFrequency:'yearly',dueDay:3},'2027-01'),null);
 assert.equal(nextDue({paymentFrequency:'monthly'},'2026-11'),null);
});
test('Ungültige Geldbeträge und Monate werden abgelehnt',()=>{
 assert.throws(()=>monthlyShare(-1,'monthly'));
 assert.throws(()=>nextDue({dueDay:1},'2026-13'));
});

test('Jahresversicherung wird nur im Fälligkeitsmonat als Abbuchung prognostiziert',()=>{
 const plan={amount:60000,startMonth:'2026-12',paymentFrequency:'yearly',dueDay:15};
 assert.equal(monthlyShare(plan.amount,plan.paymentFrequency),5000);
 assert.deepEqual(expectedInMonth(plan,'2026-11'),{amountCents:0,date:null,known:true});
 assert.deepEqual(expectedInMonth(plan,'2026-12'),{amountCents:60000,date:'2026-12-15',known:true});
 assert.deepEqual(expectedInMonth(plan,'2027-01'),{amountCents:0,date:'2027-12-15',known:true});
});
test('Unbekannte Fälligkeit darf nicht als Null-Abbuchung ausgegeben werden',()=>{
 assert.deepEqual(expectedInMonth({amount:4900,paymentFrequency:'monthly'},'2026-11'),{amountCents:0,date:null,known:false});
});
test('Vierteljährliche Abbuchung nur in den passenden Monaten',()=>{
 const plan={amount:9000,startMonth:'2026-11',paymentFrequency:'quarterly',dueDay:31};
 assert.equal(expectedInMonth(plan,'2026-11').amountCents,9000);
 assert.equal(expectedInMonth(plan,'2026-12').amountCents,0);
 assert.deepEqual(expectedInMonth(plan,'2027-02'),{amountCents:9000,date:'2027-02-28',known:true});
});

test('Ohne Startmonat sind Quartals- und Jahresfälligkeiten unbekannt',()=>{
 for(const paymentFrequency of ['quarterly','yearly']){
  const plan={amount:12000,paymentFrequency,dueDay:15};
  assert.equal(nextDue(plan,'2026-11'),null);
  assert.deepEqual(expectedInMonth(plan,'2026-11'),{amountCents:0,date:null,known:false});
  assert.equal(monthlyShare(plan.amount,paymentFrequency),paymentFrequency==='yearly'?1000:4000);
 }
 assert.deepEqual(expectedInMonth({amount:4900,paymentFrequency:'monthly',dueDay:15},'2026-11'),{amountCents:4900,date:'2026-11-15',known:true});
});
