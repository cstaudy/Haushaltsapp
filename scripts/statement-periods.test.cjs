const test=require('node:test');const assert=require('node:assert/strict');const {groupStatements}=require('../public-demo/statement-periods.js');
test('Drei Dateien werden nach Buchungsdatum statt Dateiname gruppiert',()=>{
 const r=groupStatements([
 {type:'csv',accountId:'mine',rows:[{date:'01.11.2026',amountCents:-200,description:'Einkauf'},{date:'30.10.2026',amountCents:500,description:'Gehalt'}]},
 {type:'csv',accountId:'mine',rows:[{date:'02.09.2026',amountCents:-100,description:'Brot'}]},
 {type:'pdf',accountId:'mine',rows:[{date:'15.10.2026',amountCents:-50,description:'Bus'}]}
 ]);
 assert.deepEqual(r.months.map(x=>x.month),['2026-09','2026-10','2026-11']);
 assert.equal(r.months[1].incomeCents,500);assert.equal(r.months[1].expenseCents,50);
 assert.equal(r.readOnly,true);
});
test('Ungültige Daten und Duplikate nicht zählen',()=>{
 const r=groupStatements([{type:'csv',rows:[{date:'31.02.2026',amountCents:100},{date:'01.11.2026',amountCents:100,description:'x'},{date:'01.11.2026',amountCents:100,description:'x'}]}]);
 assert.equal(r.months.length,0);assert.equal(r.issues.length,3);
});
test('Maximal drei Dateien; keine Veränderung der Eingabe',()=>{
 const files=[{type:'csv',rows:[{date:'2026-11-01',amountCents:0}]}];const before=JSON.stringify(files);
 groupStatements(files);assert.equal(JSON.stringify(files),before);
 assert.throws(()=>groupStatements([]));assert.throws(()=>groupStatements([files[0],files[0],files[0],files[0]]));
});

test('Identische Umsätze über zwei Dateien sind beide prüfpflichtig',()=>{const row={date:'2026-11-02',description:'A',amountCents:-120};const r=groupStatements([{type:'csv',rows:[row]},{type:'csv',rows:[row]}]);assert.equal(r.months.length,0);assert.equal(r.issues.length,2);});

test('Monatssummen bleiben sichere Ganzzahlen und überlaufende Zeilen werden ausgeschlossen',()=>{
 const big=Number.MAX_SAFE_INTEGER-50;
 const result=groupStatements([{type:'csv',accountId:'a',rows:[
  {date:'2026-11-01',description:'Großer Eingang',amountCents:big},
  {date:'2026-11-30',description:'Überlauf',amountCents:100}
 ]}]);
 assert.equal(result.months[0].incomeCents,big);
 assert.equal(result.months[0].count,1);
 assert.equal(result.months[0].to,'2026-11-01');
 assert.equal(result.issues.length,1);
 assert.match(result.issues[0].reason,/Zahlenbereich/);
});

test('Kollidierende Trennzeichen in Konto-ID und Beschreibung erzeugen keine falschen Dubletten',()=>{
 const result=groupStatements([
  {type:'csv',accountId:'konto|a',rows:[{date:'2026-11-01',amountCents:100,description:'Text'}]},
  {type:'csv',accountId:'konto',rows:[{date:'2026-11-01',amountCents:100,description:'a|Text'}]}
 ]);
 assert.equal(result.issues.length,0);
 assert.equal(result.months[0].count,2);
});
test('Grenzwert selbst ist noch ein gültiger Betrag',()=>{
 const result=groupStatements([{type:'csv',rows:[{date:'2026-11-01',amountCents:-Number.MAX_SAFE_INTEGER,description:'Grenzwert'}]}]);
 assert.equal(result.months.length,1);
 assert.equal(result.months[0].expenseCents,Number.MAX_SAFE_INTEGER);
 assert.equal(result.issues.length,0);
});

test('Buchungen ohne eindeutigen Text nicht als geprüfte Monatsumsätze zählen',()=>{
 const r=groupStatements([{type:'csv',accountId:'privat',rows:[
  {date:'2026-11-01',amountCents:-200},
  {date:'2026-11-02',amountCents:500,description:'  '},
  {date:'2026-11-03',amountCents:700,description:'X'.repeat(201)},
  {date:'2026-11-04',amountCents:-300,description:'Markt'}
 ]}]);
 assert.equal(r.months.length,1);
 assert.equal(r.months[0].count,1);
 assert.equal(r.months[0].expenseCents,300);
 assert.equal(r.months[0].incomeCents,0);
 assert.equal(r.issues.length,3);
 assert.ok(r.issues.every(i=>/Buchungstext/.test(i.reason)));
});

test('Fehlender Buchungstext aus CSV/PDF-Rohzeilen kann keine Dublettenidentität bilden',()=>{
 const r=groupStatements([{type:'pdf',rows:[
  {date:'2026-11-01',amountCents:100,description:null},
  {date:'2026-11-01',amountCents:100,description:''}
 ]}]);
 assert.equal(r.months.length,0);
 assert.equal(r.issues.length,2);
 assert.equal(r.readOnly,true);
});


test('CSV und PDF mit identischem Umsatz werden formatübergreifend beide ausgeschlossen',()=>{
 const row={date:'2026-11-12',amountCents:-1299,description:'Supermarkt'};
 const r=groupStatements([
  {type:'csv',accountId:'privat',rows:[row]},
  {type:'pdf',accountId:'privat',rows:[{...row}]}
 ]);
 assert.equal(r.months.length,0);
 assert.equal(r.issues.length,2);
 assert.ok(r.issues.every(x=>/Mehrdeutige identische Buchung/.test(x.reason)));
 assert.equal(r.readOnly,true);
});

test('Gleicher Umsatz auf verschiedenen Konten bleibt auch bei CSV/PDF unterscheidbar',()=>{
 const row={date:'2026-11-12',amountCents:-1299,description:'Supermarkt'};
 const r=groupStatements([
  {type:'csv',accountId:'konto-a',rows:[row]},
  {type:'pdf',accountId:'konto-b',rows:[{...row}]}
 ]);
 assert.equal(r.months.length,1);
 assert.equal(r.months[0].count,2);
 assert.equal(r.months[0].expenseCents,2598);
 assert.equal(r.issues.length,0);
});

test('Doppelte CSV/PDF-Zeilen und eine eindeutige Buchung zählen nur die eindeutige',()=>{
 const same={date:'2026-11-12',amountCents:-1299,description:'Supermarkt'};
 const r=groupStatements([
  {type:'csv',accountId:'privat',rows:[same,{date:'2026-11-13',amountCents:200000,description:'Gehalt'}]},
  {type:'pdf',accountId:'privat',rows:[{...same}]}
 ]);
 assert.equal(r.months[0].count,1);
 assert.equal(r.months[0].incomeCents,200000);
 assert.equal(r.months[0].expenseCents,0);
 assert.equal(r.issues.length,2);
});
