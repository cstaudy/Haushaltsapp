'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {amountAt,addAmountChange,effectivePlan}=require('../public-demo/contract-history.js');
test('Preisänderung ab Dezember lässt November unverändert',()=>{
 const original={id:1,amount:4999,paymentFrequency:'monthly'};
 const changed=addAmountChange(original,'2026-12',5499);
 assert.equal(amountAt(changed,'2026-11'),4999);
 assert.equal(amountAt(changed,'2026-12'),5499);
 assert.equal(amountAt(changed,'2027-01'),5499);
 assert.equal(original.amountHistory,undefined);
});
test('Mehrere Preisänderungen werden nach Gültigkeitsmonat gewählt',()=>{
 const first=addAmountChange({amount:4999},'2026-12',5499);
 const second=addAmountChange(first,'2027-03',5999);
 assert.equal(amountAt(second,'2027-02'),5499);
 assert.equal(amountAt(second,'2027-03'),5999);
 assert.equal(effectivePlan(second,'2026-11').amount,4999);
});
test('Doppelte Monate und ungültige Beträge werden abgelehnt',()=>{
 const first=addAmountChange({amount:1000},'2026-12',1100);
 assert.throws(()=>addAmountChange(first,'2026-12',1200));
 assert.equal(amountAt(addAmountChange(first,'2026-11',1200),'2026-11'),1200);
 assert.throws(()=>addAmountChange(first,'2027-01',0));
});
test('Alte Verträge ohne Historie behalten ihren bisherigen Betrag',()=>{
 assert.equal(amountAt({amount:4000},'2026-11'),4000);
});

test('Nachgetragene ältere Preisänderung überschreibt nicht den neuesten Vertragsbetrag',()=>{
 const latest=addAmountChange({amount:4999},'2027-03',5999);
 const updated=addAmountChange(latest,'2027-01',5499);
 assert.equal(updated.amount,5999);
 assert.equal(amountAt(updated,'2026-12'),4999);
 assert.equal(amountAt(updated,'2027-02'),5499);
 assert.equal(amountAt(updated,'2027-03'),5999);
 assert.equal(latest.amount,5999);
});
