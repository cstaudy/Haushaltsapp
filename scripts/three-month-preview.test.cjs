'use strict';const test=require('node:test');const assert=require('node:assert/strict');const preview=require('../public-demo/three-month-preview.js');
const f=(name,text)=>({name,bytes:new TextEncoder().encode(text)});
test('Drei CSV-Dateien nach Buchungsdatum statt Dateiname gruppieren',()=>{
 const r=preview.summarize([f('nov.csv','Datum;Text;Betrag\n01.11.2026;Markt;-20,00\n31.10.2026;Lohn;2000,00'),f('sep.csv','Datum;Text;Betrag\n01.09.2026;Bus;-3,00'),f('okt.csv','Date,Description,Amount\n2026-10-15,Shop,-12.50')]);
 assert.deepEqual(r.months.map(m=>m.month),['2026-09','2026-10','2026-11']);assert.equal(r.months[1].incomeCents,200000);assert.equal(r.months[1].expenseCents,1250);
});
test('Ungültige Beträge werden nicht umgewandelt',()=>{const r=preview.summarize([f('test.csv','Datum;Text;Betrag\n01.11.2026;Fehler;12EUR34\n02.11.2026;OK;-5,00')]);assert.equal(r.months[0].count,1);assert.equal(r.issues.length,1)});
test('Unbekannte Spalten und mehr als drei Dateien ablehnen',()=>{assert.throws(()=>preview.summarize([f('x.csv','a;b\n1;2')]));assert.throws(()=>preview.summarize([f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00')]))});
