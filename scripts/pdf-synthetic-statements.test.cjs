'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const pdf=require('../public-demo/pdf-statement-text.js');
const periods=require('../public-demo/statement-periods.js');
const preview=require('../public-demo/three-month-preview.js');
test('synthetic two-page PDF statement can be grouped across months without persistence',()=>{
 const syntheticPages=[
  'Datum | Beschreibung | Betrag (EUR)\n31.10.2026 | Gehalt | 2.000,00',
  'Datum | Beschreibung | Betrag (EUR)\n01.11.2026 | Lebensmittel | -42,30'
 ];
 const parsed=pdf.parseExtractedText(syntheticPages.join('\n'),'private');
 assert.equal(parsed.rows.length,2);assert.equal(parsed.issues.length,0);
 const grouped=periods.groupStatements([parsed]);
 assert.deepEqual(grouped.months.map(m=>m.month),['2026-10','2026-11']);
 assert.equal(grouped.months[0].incomeCents,200000);
 assert.equal(grouped.months[1].expenseCents,4230);
 assert.equal(grouped.readOnly,true);
});
test('overlapping synthetic PDF statements do not double count indistinguishable rows',()=>{
 const first=pdf.parseExtractedText('01.11.2026 | Einkauf | -12,50','private');
 const second=pdf.parseExtractedText('01.11.2026 | Einkauf | -12,50','private');
 const grouped=periods.groupStatements([first,second]);
 assert.equal(grouped.months.length,0);
 assert.equal(grouped.issues.length,2);
});
test('unknown scanned text and non-tabular layouts are not silently booked',()=>{
 const parsed=pdf.parseExtractedText('Bankauszug\nKontostand 999,99 EUR\nBuchung 01.11.2026 Einkauf 12,50 EUR','private');
 assert.equal(parsed.rows.length,0);assert.equal(parsed.issues.length,3);
});
test('synthetic PDF preview remains read-only and does not populate dashboard',()=>{
 const result=preview.summarizeExtracted([{name:'test.pdf',type:'pdf',extractedText:'01.11.2026 | Markt | -4,50'}],pdf.parseExtractedText);
 assert.equal(result.months[0].expenseCents,450);
 assert.equal(result.files.length,1);
 assert.equal(result.months[0].count,1);
});
