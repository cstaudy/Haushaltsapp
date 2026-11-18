'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {detect}=require('../public-demo/recurring-suggestions.js');
const row=(date,amountCents,description='Internet GmbH',accountId='privat')=>({date,amountCents,description,accountId});
test('Drei monatliche Abbuchungen ergeben nur einen prüfpflichtigen Vorschlag',()=>{
 const r=detect([row('2026-01-05',-4999),row('2026-02-06',-4999),row('2026-03-05',-4999)]);
 assert.equal(r.suggestions.length,1);assert.equal(r.suggestions[0].confidence,'higher');
 assert.equal(r.suggestions[0].status,'pending');assert.equal(r.suggestions[0].requiresConfirmation,true);
 assert.equal(r.suggestions[0].lastAmountCents,4999);assert.equal(r.readOnly,true);
});
test('Lebensmittel, Einnahmen und Einzelbuchungen werden nicht als Fixkosten vorgeschlagen',()=>{
 const r=detect([row('2026-01-03',-4500,'Supermarkt'),row('2026-02-20',-6500,'Supermarkt'),row('2026-03-10',-4000,'Supermarkt'),row('2026-01-05',200000,'Gehalt'),row('2026-02-05',200000,'Gehalt')]);
 assert.equal(r.suggestions.length,1);assert.equal(r.suggestions[0].likelyMonthly,false);
 assert.equal(r.suggestions[0].confidence,'review');
});
test('Getrennte private Konten werden niemals vermischt',()=>{
 const r=detect([row('2026-01-05',-5000,'Internet','max'),row('2026-02-05',-5000,'Internet','laura')]);
 assert.equal(r.suggestions.length,0);
});
test('Doppelte Zahlungen im selben Monat werden ausgeschlossen',()=>{
 const r=detect([row('2026-01-05',-5000),row('2026-01-06',-5000),row('2026-02-05',-5000)]);
 assert.equal(r.suggestions.length,0);assert.equal(r.issues.length,1);
});
test('Lückenhafte Monate und ungültige Buchungen werden nicht stillschweigend übernommen',()=>{
 const r=detect([row('2026-01-05',-5000),row('2026-03-05',-5000),row('2026-02-31',-5000)]);
 assert.equal(r.suggestions.length,0);assert.equal(r.issues.length,1);
});
test('Preisänderung wird als zu prüfender Hinweis erkannt',()=>{
 const r=detect([row('2026-01-05',-5000),row('2026-02-05',-5500)]);
 assert.equal(r.suggestions[0].amountStable,false);assert.equal(r.suggestions[0].confidence,'review');
});
