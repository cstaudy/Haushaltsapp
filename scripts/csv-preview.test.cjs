'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const csv = require('../public-demo/csv-preview.js');

test('quoted CSV with embedded separators, newline, quotes and UTF-8 BOM', () => {
  const result = csv.parseCsv('\uFEFFDatum;Text;Betrag\r\n12.11.2026;"SPAR; Markt";-32,50\r\n13.11.2026;"Zeile 1\nZeile ""2""";1.234,56\n', ';');
  assert.deepEqual(result.headers, ['Datum', 'Text', 'Betrag']);
  assert.deepEqual(result.rows, [
    ['12.11.2026', 'SPAR; Markt', '-32,50'],
    ['13.11.2026', 'Zeile 1\nZeile "2"', '1.234,56']
  ]);
  assert.deepEqual(csv.parseCsv('Date,Text,Amount\n2026-11-12,Test,100.00', ',').rows, [['2026-11-12','Test','100.00']]);
  assert.deepEqual(csv.parseCsv('Date\tText\tAmount\n2026-11-12\tTest\t100.00', '\t').headers, ['Date','Text','Amount']);
});

test('malformed CSV fails closed instead of silently changing rows', () => {
  assert.throws(() => csv.parseCsv('A;B\n"unclosed;x', ';'), /Nicht geschlossen/);
  assert.throws(() => csv.parseCsv('A;B\n"closed"x;y', ';'), /Zeichen nach/);
  assert.throws(() => csv.parseCsv('A;B\ntext;"x"y', ';'), /Zeichen nach/);
  assert.throws(() => csv.parseCsv('A;B\nx;\0', ';'), /Nullbytes/);
  assert.throws(() => csv.parseCsv('A;B\nx;1', '|'), /Trennzeichen/);
  assert.throws(() => csv.parseCsv('A;B\nx;' + 'z'.repeat(501), ';'), /500 Zeichen/);
});

test('parse euro cents without floating point rounding or ambiguous amounts', () => {
  assert.equal(csv.parseAmount('-1.234,56 EUR'), -123456);
  assert.equal(csv.parseAmount('1,234.56'), 123456);
  assert.equal(csv.parseAmount('1234,56'), 123456);
  assert.equal(csv.parseAmount('+5.00'), 500);
  assert.equal(csv.parseAmount('0,00'), 0);
  for (const value of ['1,5', '1.234', 'foo', '', '12,345.67,89', '999999999999,00']) {
    assert.equal(csv.parseAmount(value), null, value);
  }
  assert.equal(csv.parseDate('29.02.2024'), '2024-02-29');
  assert.equal(csv.parseDate('2026-11-18'), '2026-11-18');
  assert.equal(csv.parseDate('31.02.2026'), null);
  assert.deepEqual(csv.monthRange('2026-01'), ['2025-11', '2026-01']);
});

test('currency tokens and grouping are only accepted in unambiguous positions', () => {
  assert.equal(csv.parseAmount('€ -1.234,56'), -123456);
  assert.equal(csv.parseAmount('-€1.234,56'), -123456);
  assert.equal(csv.parseAmount('1 234,56 EUR'), 123456);
  assert.equal(csv.parseAmount('1\u202f234,56'), 123456);
  for (const value of ['12EUR34','1 € 2,50','-1EUR0,00','1 2,50',
    '1\t2,50','EUR 12 EUR','1 23,45','EUR12,34EUR','1,2 €']) {
    assert.equal(csv.parseAmount(value), null, value);
  }
});

test('ambiguous currency text is blocked before it can enter the import plan', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Test;12EUR34', ';');
  const data = {accounts:[{id:1}],entries:[]};
  const config = {accountId:1,month:'2026-11',mode:'amount',mapping:{date:0,label:1,amount:2}};
  const result = csv.reviewRows(table, data, config);
  assert.equal(result.items[0].status, 'Unklar');
  assert.equal(result.items[0].type, '');
  assert.equal(csv.buildImportPlan(table,data,config).candidates.length,0);
});

const fixture = {
  accounts: [{id:1,name:'Giro'}, {id:2,name:'Sparen'}],
  entries: [{id:10,accountId:1,type:'expense',date:'2026-11-12',amount:3250,label:'SPAR Markt'}],
  transfers: [{id:11,fromId:1,toId:2,date:'2026-11-13',amount:10000,label:'Sparen'}],
  fixed: [{id:12,label:'Miete',amount:70000}]
};
const mapping = {date:0, label:1, amount:2, debit:-1, credit:-1};
const config = {mode:'amount',mapping,accountId:1,month:'2026-11'};

test('preview classifies each bank row and never mutates account/booking data', () => {
  const table = {
    headers:['Datum','Text','Betrag'],
    rows:[
      ['12.11.2026','SPAR Markt','-32,50'],
      ['12.11.2026','Anderer Händler','-32,50'],
      ['13.11.2026','Eigenübertrag','-100,00'],
      ['15.10.2026','Miete November','-700,00'],
      ['15.11.2026','Gehalt','2000,00'],
      ['15.08.2026','Alt','-10,00'],
      ['31.02.2026','Ungültig','-20,00'],
      ['15.11.2026','Null','0,00'],
      ['15.11.2026']
    ]
  };
  const original = JSON.stringify(fixture);
  const result = csv.reviewRows(table, fixture, config);
  assert.deepEqual(result.items.map(x => x.status), [
    'Duplikatverdacht','Unklar','Transferverdacht','Planvorschlag',
    'Neu','Außerhalb Zeitraum','Unklar','Unklar','Unklar'
  ]);
  assert.equal(result.items[2].amount, 10000);
  assert.equal(result.items[4].type, 'income');
  assert.equal(result.items[5].reason, 'Nicht im gewählten Dreimonatsfenster');
  assert.equal(JSON.stringify(fixture), original);
  assert.equal(fixture.accounts[0].balance, undefined);
});

test('Soll/Haben mapping accepts one positive side and rejects ambiguity or negative values', () => {
  const table = {headers:['Datum','Text','Soll','Haben'], rows:[
    ['12.11.2026','Einkauf','12,00',''],
    ['13.11.2026','Gehalt','','125,00'],
    ['14.11.2026','Unklar','5,00','5,00'],
    ['15.11.2026','Negativ','-5,00',''],
    ['16.11.2026','Leer','','']
  ]};
  const result = csv.reviewRows(table, fixture, {mode:'split',month:'2026-11',accountId:1,
    mapping:{date:0,label:1,amount:-1,debit:2,credit:3}});
  assert.deepEqual(result.items.map(x=>x.type),['expense','income','','','']);
  assert.deepEqual(result.items.map(x=>x.status),['Neu','Neu','Unklar','Unklar','Unklar']);
  assert.throws(() => csv.reviewRows(table, fixture, {mode:'split',month:'2026-11',accountId:1,
    mapping:{date:0,label:1,debit:2,credit:2}}), /eindeutig/);
});

test('preview rejects missing account, missing columns and invalid selection', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n12.11.2026;Test;-2,50', ';');
  assert.throws(() => csv.reviewRows(table, fixture, {...config,accountId:999}), /Konto/);
  assert.throws(() => csv.reviewRows(table, fixture, {...config,mapping:{...mapping,date:-1}}), /Spalten/);
  assert.throws(() => csv.reviewRows(table, fixture, {...config,month:'2026-13'}), /Monat/);
});


test('explicit legacy CSV decoding preserves German umlauts and rejects invalid UTF-8', () => {
  const bytes = Uint8Array.from([68,97,116,117,109,59,84,101,120,116,10,49,59,77,252,108,108,101,114]);
  assert.throws(() => csv.decodeCsv(bytes, 'utf-8'), /Kodierung/);
  assert.equal(csv.decodeCsv(bytes, 'windows-1252'), 'Datum;Text\n1;Müller');
  assert.equal(csv.decodeCsv(bytes, 'iso-8859-1'), 'Datum;Text\n1;Müller');
  assert.throws(() => csv.decodeCsv(bytes, 'utf-16'), /unterstützte/);
  assert.throws(() => csv.decodeCsv(new Uint8Array(), 'utf-8'), /leer/);
});

test('repeated CSV rows are flagged even when no existing entry matches', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00\n17.11.2026;BUCHLADEN;-10,00\n17.11.2026;Buchladen;-11,00', ';');
  const result = csv.reviewRows(table, fixture, config);
  assert.deepEqual(result.items.map(x => x.status), ['Duplikatverdacht','Duplikatverdacht','Neu']);
  assert.match(result.items[0].reason, /alle Vorkommen manuell prüfen/);
  assert.match(result.items[1].reason, /alle Vorkommen manuell prüfen/);
});


test('opening balance cutoff flags transactions on or before the selected date', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n14.11.2026;Alt;-20,00\n15.11.2026;Stichtag;-30,00\n16.11.2026;Neu;-40,00', ';');
  const before = JSON.stringify(fixture);
  const result = csv.reviewRows(table, fixture, {...config, openingDate:'2026-11-15'});
  assert.deepEqual(result.items.map(x => x.status), ['Vor Startsaldo','Vor Startsaldo','Neu']);
  assert.equal(JSON.stringify(fixture), before);
  assert.throws(() => csv.reviewRows(table, fixture, {...config, openingDate:'2026-02-31'}), /Stichtag/);
});


test('read-only import plan includes only new rows and stable candidate fingerprints', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n12.11.2026;SPAR Markt;-32,50\n16.11.2026;Buchladen;-10,00\n16.11.2026;Buchladen;-10,00\n15.11.2026;Gehalt;200,00', ';');
  const before = JSON.stringify(fixture);
  const plan = csv.buildImportPlan(table, fixture, {...config,openingDate:'2026-11-15'});
  assert.equal(plan.writable, false);
  assert.equal(plan.total, 4);
  assert.deepEqual(plan.candidates.map(x => x.number), []);
  assert.deepEqual(plan.blocked.map(x => x.status), ['Vor Startsaldo','Duplikatverdacht','Duplikatverdacht','Vor Startsaldo']);
  assert.equal(plan.writable, false);
  assert.equal(plan.blocked.length, 4);
  assert.equal(JSON.stringify(fixture), before);
});


test('audit summary exposes no bank statement descriptions or raw CSV contents', () => {
  const secret = 'PRIVATER VERWENDUNGSZWECK 123';
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;' + secret + ';-12,00', ';');
  const summary = csv.buildAuditSummary(table, fixture, config);
  assert.equal(summary.schema, 'haushaltsapp.csv-audit.v1');
  assert.equal(summary.rows, 1);
  assert.equal(summary.candidateCount, 1);
  assert.equal(summary.blockedCount, 0);
  assert.equal(summary.writePerformed, false);
  assert.equal(summary.importAuthorized, false);
  assert.equal(JSON.stringify(summary).includes(secret), false);
  assert.deepEqual(summary.period, ['2026-09','2026-11']);
  assert.equal(summary.counts.Neu, 1);
});


test('exported audit JSON is parseable, deterministic and contains no raw statement data', () => {
  const secret = 'PERSOENLICHER KONTOAUSZUG';
  const table = csv.parseCsv('Datum;Text;Betrag\n18.11.2026;' + secret + ';-45,00', ';');
  const before = JSON.stringify(fixture);
  const output = csv.exportAuditJson(table, fixture, config);
  assert.deepEqual(JSON.parse(output), csv.buildAuditSummary(table, fixture, config));
  assert.equal(output, csv.exportAuditJson(table, fixture, config));
  assert.equal(output.includes(secret), false);
  assert.equal(output.includes('4500'), false);
  assert.equal(output.includes('"accountId"'), false);
  assert.equal(JSON.stringify(fixture), before);
});


test('cross-file journal matching blocks known candidates without changing any data', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00\n18.11.2026;Bäcker;-3,00', ';');
  const plan = csv.buildImportPlan(table, fixture, config);
  const journal = [{fingerprint:plan.candidates[0].fingerprint}];
  const originalPlan = JSON.stringify(plan);
  const originalJournal = JSON.stringify(journal);
  const result = csv.reviewAgainstJournal(plan, journal);
  assert.equal(result.writable, false);
  assert.deepEqual(result.candidates.map(x => x.number), [2]);
  assert.deepEqual(result.blocked.map(x => x.status), ['Bereits im Journal']);
  assert.equal(JSON.stringify(plan), originalPlan);
  assert.equal(JSON.stringify(journal), originalJournal);
  assert.equal(csv.reviewAgainstJournal(plan, []).candidates.length, 2);
  assert.throws(() => csv.reviewAgainstJournal(plan, [{fingerprint:123}]), /Journaleintrag/);
  assert.throws(() => csv.reviewAgainstJournal({...plan,writable:true}, []), /schreibgeschützter Importplan/);
});


test('journal reconciliation rejects malformed and repeated candidate keys', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00', ';');
  const plan = csv.buildImportPlan(table, fixture, config);
  const duplicate = {...plan, candidates:[plan.candidates[0], {...plan.candidates[0], number:2}]};
  const result = csv.reviewAgainstJournal(duplicate, []);
  assert.equal(result.candidates.length, 0);
  assert.deepEqual(result.blocked.map(x=>x.status), ['Duplikatverdacht','Duplikatverdacht']);
  assert.throws(() => csv.reviewAgainstJournal({...plan,candidates:[{fingerprint:null}]}, []), /Importkandidat/);
});


test('descriptions longer than stored identity are blocked instead of silently truncated', () => {
  const prefix = 'A'.repeat(120);
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;' + prefix + 'X;-10,00\n17.11.2026;' + prefix + 'Y;-10,00', ';');
  const review = csv.reviewRows(table, fixture, config);
  assert.deepEqual(review.items.map(x => x.status), ['Unklar','Unklar']);
  assert.ok(review.items.every(x => /über 120 Zeichen/.test(x.reason)));
  const plan = csv.buildImportPlan(table, fixture, config);
  assert.equal(plan.candidates.length, 0);
  assert.equal(plan.blocked.length, 2);
});


test('invalid CSV rows keep their error status even when their visible fields match', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n31.02.2026;Gleich;-10,00\n31.02.2026;Gleich;-10,00\n17.11.2026;Normal;-10,00', ';');
  const review = csv.reviewRows(table, fixture, config);
  assert.deepEqual(review.items.map(x=>x.status), ['Unklar','Unklar','Neu']);
  assert.equal(csv.buildImportPlan(table, fixture, config).candidates.length, 1);
});


test('audit download readiness requires valid mapping and account', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00', ';');
  assert.equal(csv.canExportAudit(table, fixture, config), true);
  assert.equal(csv.canExportAudit(null, fixture, config), false);
  assert.equal(csv.canExportAudit(table, fixture, {...config,accountId:'unknown'}), false);
  assert.equal(csv.canExportAudit(table, fixture, {...config,mapping:{...config.mapping,date:-1}}), false);
  assert.throws(() => csv.exportAuditJson(table, fixture, {...config,accountId:'unknown'}), /Konto/);
});


test('journal JSON restore preview checks schema and never writes data', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00', ';');
  const plan = csv.buildImportPlan(table, fixture, config);
  const journal = {schema:'haushaltsapp.csv-journal.v1', records:[{fingerprint:plan.candidates[0].fingerprint}]};
  const before = JSON.stringify(fixture);
  const result = csv.previewJournalRestore(JSON.stringify(journal), plan);
  assert.deepEqual(result, {schema:'haushaltsapp.csv-journal.v1',journalEntries:1,
    candidateCount:0,blockedCount:1,writePerformed:false,restorePerformed:false});
  assert.equal(JSON.stringify(fixture), before);
  assert.throws(()=>csv.previewJournalRestore('{bad', plan), /JSON/);
  assert.throws(()=>csv.previewJournalRestore(JSON.stringify({...journal,schema:'other'}), plan), /Journalformat/);
  assert.throws(()=>csv.previewJournalRestore(JSON.stringify({...journal,records:[...journal.records,...journal.records]}), plan), /Doppelter/);
  assert.throws(()=>csv.previewJournalRestore(JSON.stringify({...journal,extra:true}), plan), /Journalformat/);
});


test('browser UI exposes only a read-only journal file preview', () => {
  const fs = require('node:fs');
  const source = fs.readFileSync(require('node:path').join(__dirname,'../public-demo/csv-preview.js'),'utf8');
  assert.match(source, /id="csv-preview-journal-file"/);
  assert.match(source, /previewJournalRestore\(text, plan\)/);
  assert.match(source, /Keine Wiederherstellung, keine Buchung/);
  assert.doesNotMatch(source, /localStorage\.setItem|fetch\(/);
});


test('file selection epoch guards against stale asynchronous read results', () => {
  const fs = require('node:fs');
  const source = fs.readFileSync(require('node:path').join(__dirname,'../public-demo/csv-preview.js'),'utf8');
  assert.match(source, /const requestEpoch = \+\+selectionEpoch;\s+const file/);
  assert.equal((source.match(/if \(requestEpoch !== selectionEpoch\) return;/g) || []).length, 4);
  assert.match(source, /if \(e\.target\.id !== 'csv-preview-clear'\) return;\s+\+\+selectionEpoch/);
});


test('stale file read failures cannot replace a newer preview error or state', () => {
  const fs = require('node:fs');
  const source = fs.readFileSync(require('node:path').join(__dirname,'../public-demo/csv-preview.js'),'utf8');
  assert.match(source, /catch \(err\) \{\s*if \(requestEpoch !== selectionEpoch\) return;\s*state\.error = err\.message;/);
  assert.match(source, /catch \(err\) \{\s*if \(requestEpoch !== selectionEpoch\) return;\s*state\.error = err\.message; state\.table = null/);
});


test('direct journal comparison rejects duplicate records consistently with JSON preview', () => {
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;Buchladen;-10,00', ';');
  const plan = csv.buildImportPlan(table, fixture, config);
  const record = {fingerprint:plan.candidates[0].fingerprint};
  assert.throws(() => csv.reviewAgainstJournal(plan, [record, record]), /Doppelter Journaleintrag/);
});


test('invalid overlong label cannot falsely mark a valid 120-character label as duplicate', () => {
  const prefix = 'B'.repeat(120);
  const table = csv.parseCsv('Datum;Text;Betrag\n17.11.2026;' + prefix + 'X;-10,00\n17.11.2026;' + prefix + ';-10,00', ';');
  const review = csv.reviewRows(table, fixture, config);
  assert.deepEqual(review.items.map(x => x.status), ['Unklar','Neu']);
  const plan = csv.buildImportPlan(table, fixture, config);
  assert.equal(plan.candidates.length, 1);
  assert.equal(plan.candidates[0].label, prefix);
  assert.equal(plan.blocked[0].status, 'Unklar');
});


test('recurring fixed-cost hints tolerate weekend shifts but reject arbitrary date jumps', () => {
  const rows = 'Datum;Text;Betrag\n15.09.2026;Klimaticket Muster;-99,00\n15.10.2026;Klimaticket Muster;-99,00\n16.11.2026;Klimaticket Muster;-99,00';
  const table = csv.parseCsv(rows, ';');
  const before = JSON.stringify(fixture);
  const hints = csv.detectRecurringExpenses(table, fixture, config);
  assert.equal(hints.length, 1);
  assert.equal(hints[0].frequency, 'monthly');
  assert.equal(hints[0].amount, 9900);
  assert.equal(hints[0].createPerformed, false);
  assert.deepEqual(hints[0].months, ['2026-09','2026-10','2026-11']);
  assert.equal(JSON.stringify(fixture), before);
  assert.equal(csv.detectRecurringExpenses(csv.parseCsv('Datum;Text;Betrag\n02.09.2026;Ticket;-99,00\n09.10.2026;Ticket;-99,00\n01.11.2026;Ticket;-99,00',';'), fixture, config).length, 0);
  assert.equal(csv.detectRecurringExpenses(csv.parseCsv('Datum;Text;Betrag\n02.09.2026;Ticket;-99,00\n04.10.2026;Ticket;-99,00',';'), fixture, config).length, 0);
});
