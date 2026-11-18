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
 assert.equal(r.months[0].count,1);assert.equal(r.issues.length,2);
});
test('Maximal drei Dateien; keine Veränderung der Eingabe',()=>{
 const files=[{type:'csv',rows:[{date:'2026-11-01',amountCents:0}]}];const before=JSON.stringify(files);
 groupStatements(files);assert.equal(JSON.stringify(files),before);
 assert.throws(()=>groupStatements([]));assert.throws(()=>groupStatements([files[0],files[0],files[0],files[0]]));
});
