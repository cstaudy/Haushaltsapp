import test from 'node:test';
import assert from 'node:assert/strict';
import {parseBankStatementCsv} from './bank-statement-csv.mjs';

test('parses Austrian semicolon exports with quoted text, decimal comma and signed entries',()=>{
 const result=parseBankStatementCsv('Buchungsdatum;Betrag;Verwendungszweck\n31.12.2026;"2.345,67";"Gehalt; Dezember"\n30.12.2026;-48,90;Supermarkt\n');
 assert.deepEqual(result.transactions,[
  {rowNumber:2,bookedOn:'2026-12-31',amountCents:234567,description:'Gehalt; Dezember'},
  {rowNumber:3,bookedOn:'2026-12-30',amountCents:-4890,description:'Supermarkt'},
 ]);
 assert.deepEqual(result.rejectedRows,[]);
});

test('parses comma separated exports with decimal point and ISO dates',()=>{
 const result=parseBankStatementCsv('Date,Amount,Description\n2026-12-01,1234.56,Salary\n');
 assert.equal(result.transactions[0].bookedOn,'2026-12-01');
 assert.equal(result.transactions[0].amountCents,123456);
 assert.equal(result.transactions[0].description,'Salary');
});

test('does not invent amounts or accept invalid dates and missing required headers',()=>{
 assert.throws(()=>parseBankStatementCsv('Datum;Betrag\n31.02.2026;100,00\n'),/Keine gültigen Buchungszeilen/);
 assert.throws(()=>parseBankStatementCsv('Name;Umsatz\nGehalt;2500,00\n'),/Buchungsdatum/);
 assert.throws(()=>parseBankStatementCsv('Buchungstag;Betrag\n2026-12-01;unbekannt\n'),/Keine gültigen Buchungszeilen/);
});

test('rejects malformed, oversized and excessive CSV inputs',()=>{
 assert.throws(()=>parseBankStatementCsv(''),/zwischen 1 Byte/);
 assert.throws(()=>parseBankStatementCsv('Datum;Betrag\n"31.12.2026;100,00\n'),/nicht geschlossenes Anführungszeichen/);
 assert.throws(()=>parseBankStatementCsv(`Datum;Betrag\n${'x'.repeat(1_000_001)}`),/zwischen 1 Byte und 1 MB/);
});
