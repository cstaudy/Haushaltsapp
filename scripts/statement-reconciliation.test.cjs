'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reconcile}=require('../public-demo/statement-reconciliation.js');
const plan={id:1,label:'Internet GmbH',amount:4999,scope:'private',sourceAccountId:'a',paymentFrequency:'monthly',startMonth:'2026-01',dueDay:5};
const row=(date,amountCents,description='Internet GmbH',accountId='a')=>({date,amountCents,description,accountId});
test('Bestätigter privater Vertrag passt zur CSV-Abbuchung',()=>{const r=reconcile([plan],[row('2026-11-06',-4999)],'a','2026-11');assert.equal(r.results[0].status,'matched');assert.equal(r.readOnly,true);});
test('Betragsabweichung wird markiert statt überschrieben',()=>{assert.equal(reconcile([plan],[row('2026-11-05',-5999)],'a','2026-11').results[0].status,'amount-differs');});
test('Nicht gefunden ist keine bestätigte ausgebliebene Zahlung',()=>{assert.equal(reconcile([plan],[],'a','2026-11').results[0].status,'not-found');});
test('Doppelte passende Zahlungen bleiben mehrdeutig',()=>{assert.equal(reconcile([plan],[row('2026-11-05',-4999),row('2026-11-06',-4999)],'a','2026-11').results[0].status,'ambiguous');});
test('Andere Konten und gemeinsame Verträge werden nicht abgeglichen',()=>{assert.equal(reconcile([plan],[row('2026-11-05',-4999,'Internet GmbH','b')],'a','2026-11').results[0].status,'not-found');assert.equal(reconcile([{...plan,scope:'shared'}],[row('2026-11-05',-4999)],'a','2026-11').results.length,0);});
test('Ohne Fälligkeitstag kein erfundener Match',()=>{assert.equal(reconcile([{...plan,dueDay:null}],[row('2026-11-05',-4999)],'a','2026-11').results[0].status,'unknown-date');});

test('Eine einzelne Abbuchung darf nicht zwei privaten Verträgen zugeordnet werden',()=>{
 const other={...plan,id:2,label:'Internet GmbH'};
 for(const plans of [[plan,other],[other,plan]]){
  const r=reconcile(plans,[row('2026-11-05',-4999)],'a','2026-11');
  assert.deepEqual(r.results.map(x=>x.status),['ambiguous','ambiguous']);
  assert.equal(r.unmatchedRows,1);
 }
});

test('Eindeutige verschiedene Vertragsabbuchungen bleiben zuordenbar',()=>{
 const other={...plan,id:2,label:'Strom AG',amount:3000};
 const r=reconcile([plan,other],[row('2026-11-05',-4999),row('2026-11-05',-3000,'Strom AG')],'a','2026-11');
 assert.deepEqual(r.results.map(x=>x.status),['matched','matched']);
 assert.equal(r.unmatchedRows,0);
});

test('Abgleich erkennt nur echte ISO-Daten und verwirft ungültige Datumsangaben',()=>{
 const r=reconcile([plan],[row('2026-11-05',-4999)],'a','2026-11');
 assert.equal(r.results[0].status,'matched');
 const invalid=reconcile([plan],[row('2026-11-xx',-4999)],'a','2026-11');
 assert.equal(invalid.results[0].status,'not-found');
});

test('Unmögliche ISO-Kalendertage werden nicht durch Date.parse normalisiert',()=>{
 for(const invalidDate of ['2026-11-00','2026-11-31','2026-02-30','2026-13-05','2026-11-xx']){
  const r=reconcile([plan],[row(invalidDate,-4999)],'a','2026-11');
  assert.equal(r.results[0].status,'not-found',invalidDate);
  assert.equal(r.unmatchedRows,1,invalidDate);
 }
});
