'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summary,timeline}=require('../public-demo/contract-payments.js');
const plan={id:7,amount:4999,startMonth:'2026-01',paymentFrequency:'monthly',dueDay:5};
const entry=(date,amount,fixedId=7)=>({type:'expense',date,amount,fixedId});
test('Vertragszahlung aus bereits zugeordneten Buchungen bestätigt',()=>{
 const r=summary(plan,[entry('2026-11-06',4999)],'2026-11');
 assert.equal(r.status,'matched');assert.equal(r.paidCents,4999);assert.equal(r.readOnly,true);
});
test('Fehlende Zuordnung bleibt ungeklärt, nicht unbezahlt',()=>{assert.equal(summary(plan,[],'2026-11').status,'unconfirmed');});
test('Abweichung und fremde Buchungen werden getrennt',()=>{
 const r=summary(plan,[entry('2026-11-06',5999),entry('2026-11-06',9999,8)],'2026-11');
 assert.equal(r.status,'amount-differs');assert.equal(r.paidCents,5999);
});
test('Jahresvertrag hat Monate ohne geplante Abbuchung',()=>{
 const yearly={...plan,amount:60000,paymentFrequency:'yearly',startMonth:'2026-12'};
 assert.equal(summary(yearly,[],'2026-11').status,'no-payment-due');
 assert.equal(summary(yearly,[],'2026-12').status,'unconfirmed');
 assert.equal(summary(yearly,[entry('2026-11-15',60000)],'2026-11').status,'unexpected-payment');
});
test('Preisverlauf wird pro Monat berücksichtigt',()=>{
 const changed={...plan,baseAmount:4999,amount:5499,amountHistory:[{fromMonth:'2026-12',amount:5499}]};
 assert.equal(summary(changed,[entry('2026-11-05',4999)],'2026-11').status,'matched');
 assert.equal(summary(changed,[entry('2026-12-05',5499)],'2026-12').status,'matched');
});
test('Zeitraum enthält genau die vergangenen Monate',()=>{
 const rows=timeline(plan,[],'2026-01',6);assert.deepEqual(rows.map(x=>x.month),['2026-01','2025-12','2025-11','2025-10','2025-09','2025-08']);
});

test('Buchung am Monatsanfang kann dem Vormonat eindeutig zugeordnet werden',()=>{
 const endMonth={...plan,dueDay:31};
 const rows=timeline(endMonth,[entry('2026-12-02',4999)],'2026-12',2);
 assert.equal(rows[1].month,'2026-11');
 assert.equal(rows[1].status,'matched');
 assert.equal(rows[1].shifted,true);
 assert.equal(rows[0].status,'unconfirmed');
 assert.equal(rows[0].paidCents,0);
});
test('Mehrdeutige Monatswechsel-Zahlungen werden nicht automatisch zugeordnet',()=>{
 const endMonth={...plan,dueDay:30};
 const rows=timeline(endMonth,[entry('2026-12-01',4999),entry('2026-12-02',4999)],'2026-12',2);
 assert.equal(rows[1].status,'ambiguous');
 assert.equal(rows[1].paidCents,0);
});
test('Abweichender Betrag wird nicht automatisch über Monatsgrenzen verschoben',()=>{
 const rows=timeline({...plan,dueDay:30},[entry('2026-12-02',5999)],'2026-12',2);
 assert.equal(rows[1].status,'unconfirmed');
 assert.equal(rows[0].paidCents,5999);
});

test('Mehrdeutige Zahlung kann explizit einem Vertragsmonat zugeordnet werden',()=>{
 const planEnd={...plan,dueDay:30};
 const first={...entry('2026-12-01',4999),id:101},second={...entry('2026-12-02',4999),id:102};
 const {candidates}=require('../public-demo/contract-payments.js');
 assert.equal(candidates(planEnd,[first,second],'2026-11').length,2);
 const rows=timeline(planEnd,[first,second],'2026-12',2,{'101':{fixedId:7,month:'2026-11'}});
 assert.equal(rows[1].status,'matched');
 assert.equal(rows[1].manual,true);
 assert.equal(rows[1].paidCents,4999);
 assert.equal(rows[0].paidCents,4999);
});
test('Fremde Verträge und ungültige Kandidaten können nicht ausgewählt werden',()=>{
 const {candidates}=require('../public-demo/contract-payments.js');
 const end={...plan,dueDay:30};
 assert.equal(candidates(end,[{...entry('2026-12-01',4999,8),id:33}],'2026-11').length,0);
 assert.equal(candidates(end,[{...entry('2026-12-01',5999),id:34}],'2026-11').length,0);
});

test('Gelöschte oder geänderte Buchungen entwerten manuelle Monatszuordnungen',()=>{
 const {assignmentIssues}=require('../public-demo/contract-payments.js');
 const p={...plan,dueDay:30};
 const original={...entry('2026-12-02',4999),id:101};
 const manual={'101':{fixedId:7,month:'2026-11'}};
 assert.equal(assignmentIssues([p],[original],manual).length,0);
 assert.equal(assignmentIssues([p],[],manual)[0].reason,'entry-missing');
 assert.equal(assignmentIssues([p],[{...original,amount:5999}],manual)[0].reason,'amount-changed');
 assert.equal(assignmentIssues([p],[{...original,date:'2026-12-20'}],manual)[0].reason,'date-changed');
 assert.equal(assignmentIssues([p],[{...original,fixedId:8}],manual)[0].reason,'link-changed');
 const rows=timeline(p,[{...original,amount:5999}],'2026-12',2,manual);
 assert.equal(rows[1].manual,false);
 assert.equal(rows[1].status,'unconfirmed');
});

test('Ungültige Kalendertage werden nicht als Vertragszahlung gezählt',()=>{
 assert.equal(summary(plan,[entry('2026-02-30',4999)],'2026-02').status,'unconfirmed');
 assert.equal(summary(plan,[entry('2026-04-31',4999)],'2026-04').status,'unconfirmed');
 assert.equal(summary(plan,[entry('2028-02-29',4999)],'2028-02').status,'matched');
});
test('Beschädigte manuelle Zuordnungen lassen die Übersicht nicht abstürzen',()=>{
 const {assignmentIssues}=require('../public-demo/contract-payments.js');
 const p={...plan,dueDay:30};
 const e={...entry('2026-12-02',4999),id:101};
 assert.equal(assignmentIssues([p],[e],{'101':null})[0].reason,'contract-missing');
 assert.equal(assignmentIssues([p],[e],{'101':{fixedId:7}})[0].reason,'date-invalid');
 assert.equal(timeline(p,[e],'2026-12',2,{'101':null})[1].manual,false);
});

test('Veraltete Monatsentscheidung blockiert neue gültige Kandidaten nicht',()=>{
 const {candidates,assignmentIssues}=require('../public-demo/contract-payments.js');
 const p={...plan,dueDay:30};
 const e={...entry('2026-12-02',4999),id:101};
 const stale={'101':{fixedId:7,month:'2026-10'}};
 assert.equal(assignmentIssues([p],[e],stale)[0].reason,'date-changed');
 assert.deepEqual(candidates(p,[e],'2026-11',stale).map(x=>x.id),[101]);
 const valid={'101':{fixedId:7,month:'2026-11'}};
 assert.deepEqual(candidates(p,[e],'2026-10',valid),[]);
});

test('Manuell verschobene Zahlung erscheint nicht doppelt in Einzelmonatsübersicht',()=>{
 const p={...plan,dueDay:30};
 const e={...entry('2026-12-02',4999),id:101};
 const manual={'101':{fixedId:7,month:'2026-11'}};
 assert.equal(summary(p,[e],'2026-11',manual).status,'matched');
 const december=summary(p,[e],'2026-12',manual);
 assert.equal(december.paidCents,0);
 assert.equal(december.linkedCount,0);
 assert.equal(december.status,'unconfirmed');
 assert.equal(timeline(p,[e],'2026-12',2,manual).reduce((sum,x)=>sum+x.paidCents,0),4999);
});

test('Kalenderprüfung berücksichtigt Jahrhundert-Schaltjahre korrekt',()=>{
 const old={...plan,startMonth:'1900-01'};
 assert.equal(summary(old,[entry('1900-02-29',4999)],'1900-02').status,'unconfirmed');
 const leap={...plan,startMonth:'2000-01'};
 assert.equal(summary(leap,[entry('2000-02-29',4999)],'2000-02').status,'matched');
 assert.equal(summary(plan,[entry('0000-02-29',4999)],'2026-02').status,'unconfirmed');
});

test('Passende Zahlung im Sollmonat wird nicht durch Nachbarmonatskandidaten mehrdeutig',()=>{
 const p={...plan,dueDay:30};
 const entries=[entry('2026-11-30',4999),entry('2026-12-01',4999),entry('2026-12-02',4999)];
 const result=summary(p,entries,'2026-11');
 assert.equal(result.status,'matched');
 assert.equal(result.paidCents,4999);
 assert.equal(result.linkedCount,1);
 assert.equal(result.shifted,false);
});
