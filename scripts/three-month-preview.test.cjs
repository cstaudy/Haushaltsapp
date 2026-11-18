'use strict';const test=require('node:test');const assert=require('node:assert/strict');const preview=require('../public-demo/three-month-preview.js');
const f=(name,text)=>({name,bytes:new TextEncoder().encode(text)});
test('Drei CSV-Dateien nach Buchungsdatum statt Dateiname gruppieren',()=>{
 const r=preview.summarize([f('nov.csv','Datum;Text;Betrag\n01.11.2026;Markt;-20,00\n31.10.2026;Lohn;2000,00'),f('sep.csv','Datum;Text;Betrag\n01.09.2026;Bus;-3,00'),f('okt.csv','Date,Description,Amount\n2026-10-15,Shop,-12.50')]);
 assert.deepEqual(r.months.map(m=>m.month),['2026-09','2026-10','2026-11']);assert.equal(r.months[1].incomeCents,200000);assert.equal(r.months[1].expenseCents,1250);
});
test('Ungültige Beträge werden nicht umgewandelt',()=>{const r=preview.summarize([f('test.csv','Datum;Text;Betrag\n01.11.2026;Fehler;12EUR34\n02.11.2026;OK;-5,00')]);assert.equal(r.months[0].count,1);assert.equal(r.issues.length,1)});
test('Unbekannte Spalten und mehr als drei Dateien ablehnen',()=>{assert.equal(preview.summarize([f('x.csv','a;b\n1;2')]).rejected.length,1);assert.throws(()=>preview.summarize([f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00'),f('x.csv','Datum;Text;Betrag\n01.11.2026;x;1,00')]))});

test('Kontozuordnung bleibt in Vorschau und beeinflusst Dublettenprüfung',()=>{const one=f('eins.csv','Datum;Text;Betrag\n01.11.2026;Test;-1,00'),two=f('zwei.csv','Datum;Text;Betrag\n01.11.2026;Test;-1,00');one.accountId='privat-1';two.accountId='privat-2';const r=preview.summarize([one,two]);assert.equal(r.months[0].count,2);assert.equal(r.issues.length,0);assert.deepEqual(r.files.map(x=>x.accountId),['privat-1','privat-2']);});

test('Eine kaputte Datei blockiert nicht die zwei lesbaren Dateien',()=>{const r=preview.summarize([f('gut.csv','Datum;Text;Betrag\n01.11.2026;Lohn;500,00'),f('kaputt.csv','x;y\n1;2'),f('gut2.csv','Datum;Text;Betrag\n02.10.2026;Brot;-2,00')]);assert.deepEqual(r.months.map(x=>x.month),['2026-10','2026-11']);assert.equal(r.rejected.length,1);assert.equal(r.rejected[0].name,'kaputt.csv');});

test('Datenqualität zeigt unlesbare Dateien und Prüfhinweise ohne Vollständigkeitsbehauptung',()=>{
 const result=preview.summarize([f('gut.csv','Datum;Text;Betrag\n01.11.2026;Lohn;100,00'),f('falsch.csv','x;y\n1;2')]);
 const q=preview.qualitySummary(result,3,1);
 assert.equal(q.counted,1);assert.equal(q.unreadable,2);assert.equal(q.noKnownIssues,false);assert.match(q.status,/Unvollständige Vorschau/);
 const clean=preview.qualitySummary(preview.summarize([f('gut.csv','Datum;Text;Betrag\n01.11.2026;Lohn;100,00')]),1);
 assert.equal(clean.noKnownIssues,true);assert.match(clean.status,/Dateivollständigkeit nicht bestätigt/);
});

test('PDF mit CSV-Endung wird nicht als Kontoauszug geparst',()=>{
 const r=preview.summarize([{name:'auszug.csv',bytes:new TextEncoder().encode('%PDF-1.7\nDatum;Text;Betrag\n01.11.2026;Fake;100,00')}]);
 assert.equal(r.files.length,0);assert.equal(r.rejected.length,1);assert.match(r.rejected[0].reason,/PDF-Inhalt/);
});
test('Binärdaten und CSV ohne gültige Buchung werden abgewiesen',()=>{
 const binary=preview.summarize([{name:'daten.csv',bytes:Uint8Array.from([68,97,116,117,109,0,49])}]);
 assert.equal(binary.rejected.length,1);assert.match(binary.rejected[0].reason,/Binärdatei/);
 const empty=preview.summarize([f('leer.csv','Datum;Text;Betrag\n31.02.2026;Falsch;3,00')]);
 assert.equal(empty.files.length,0);assert.match(empty.rejected[0].reason,/Keine eindeutig/);
});

test('Doppelte Buchungen zählen nicht als geprüfte Monatsumsätze',()=>{
 const row='Datum;Text;Betrag\n01.11.2026;Beispiel;-10,00';
 const result=preview.summarize([f('a.csv',row),f('b.csv',row)]);
 const quality=preview.qualitySummary(result,2);
 assert.equal(quality.parsed,2);
 assert.equal(quality.counted,0);
 assert.equal(quality.excluded,2);
 assert.equal(quality.flagged,2);
 assert.equal(quality.noKnownIssues,false);
});

test('Buchungstag statt Valutadatum für die Monatszuordnung nutzen',()=>{
 const csv='Buchungstag;Valutadatum;Buchung;Betrag (EUR)\n31.10.2026;02.11.2026;Supermarkt;-19,90';
 const result=preview.summarize([f('bank.csv',csv)]);
 assert.equal(result.rejected.length,0);
 assert.deepEqual(result.months.map(x=>x.month),['2026-10']);
 assert.equal(result.months[0].expenseCents,1990);
});
test('Nur Valutadatum ohne Buchungstag nicht als Buchungsdatum umdeuten',()=>{
 const result=preview.summarize([f('bank.csv','Valutadatum;Buchung;Betrag\n02.11.2026;Kauf;-19,90')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
});

test('Mehrere mögliche Datums- oder Betragsspalten erfordern manuelle Klärung',()=>{
 const dates=preview.summarize([f('daten.csv','Buchungstag;Buchungsdatum;Text;Betrag\n01.11.2026;02.11.2026;Beispiel;-5,00')]);
 assert.equal(dates.files.length,0);assert.equal(dates.rejected.length,1);
 const amounts=preview.summarize([f('daten.csv','Datum;Text;Betrag;Umsatz\n01.11.2026;Beispiel;-5,00;-5,00')]);
 assert.equal(amounts.files.length,0);assert.equal(amounts.rejected.length,1);
 const splitAndAmount=preview.summarize([f('daten.csv','Datum;Text;Betrag;Soll;Haben\n01.11.2026;Beispiel;-5,00;5,00;')]);
 assert.equal(splitAndAmount.rejected.length,1);
});

test('Soll/Haben: positive Werte richtig signieren, negative Werte nicht stillschweigend umdeuten',()=>{
 const valid=preview.summarize([f('split.csv','Datum;Text;Soll;Haben\n01.11.2026;Einkauf;12,50;\n02.11.2026;Gehalt;;100,00')]);
 assert.equal(valid.rejected.length,0);
 assert.equal(valid.months[0].expenseCents,1250);
 assert.equal(valid.months[0].incomeCents,10000);
 const ambiguous=preview.summarize([f('split.csv','Datum;Text;Soll;Haben\n01.11.2026;Einkauf;-12,50;\n02.11.2026;Gehalt;;100,00')]);
 assert.equal(ambiguous.months[0].expenseCents,0);
 assert.equal(ambiguous.months[0].incomeCents,10000);
 assert.equal(ambiguous.issues.length,1);
 assert.match(ambiguous.issues[0].reason,/negativ/);
});

test('CSV-Umsatzspalten mit Währungszusatz werden korrekt zugeordnet',()=>{
 const result=preview.summarize([f('umsatz.csv','Buchungstag;Buchung;Umsatz (EUR)\n30.11.2026;Markt;-12,50\n01.12.2026;Lohn;1.500,00')]);
 assert.equal(result.rejected.length,0);
 assert.deepEqual(result.months.map(m=>m.month),['2026-11','2026-12']);
 assert.equal(result.months[0].expenseCents,1250);
 assert.equal(result.months[1].incomeCents,150000);
});
test('Mehrdeutige CSV-Umsatz- und Betragsspalten werden abgelehnt',()=>{
 const result=preview.summarize([f('unklar.csv','Datum;Text;Betrag;Umsatz (EUR)\n01.11.2026;Markt;-12,50;-12,50')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
});

test('Fremdwährungs-Spalten dürfen nicht als Euro-Monatsumsatz erscheinen',()=>{
 for(const heading of ['Betrag (USD)','Umsatz (CHF)','Amount (GBP)']){
  const result=preview.summarize([f('fremd.csv','Datum;Text;'+heading+'\n01.11.2026;Test;100,00')]);
  assert.equal(result.files.length,0,heading);
  assert.equal(result.rejected.length,1,heading);
 }
});
test('Euro-Währungskennzeichnungen bleiben erlaubt',()=>{
 for(const heading of ['Betrag (EUR)','Betrag (€)','Umsatz (EUR)','Umsatz (€)']){
  const result=preview.summarize([f('euro.csv','Datum;Text;'+heading+'\n01.11.2026;Test;-5,00')]);
  assert.equal(result.rejected.length,0,heading);
  assert.equal(result.months[0].expenseCents,500,heading);
 }
});
test('Eine zusätzliche Fremdwährungsspalte verhindert stille Euro-Auswahl',()=>{
 const result=preview.summarize([f('gemischt.csv','Datum;Text;Betrag;Umsatz (USD)\n01.11.2026;Test;-5,00;-6,00')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
});

test('Auftraggeber und Zahlungspartner sind eindeutige CSV-Beschreibungsspalten',()=>{
 for(const label of ['Auftraggeber','Auftraggeber/in','Zahlungspartner','Zahlungspartner/in']){
  const result=preview.summarize([f('bank.csv','Buchungstag;'+label+';Betrag (EUR)\n01.11.2026;Test;-7,50')]);
  assert.equal(result.rejected.length,0,label);
  assert.equal(result.months[0].expenseCents,750,label);
 }
});
test('Mehrere mögliche CSV-Beschreibungsspalten erfordern manuelle Klärung',()=>{
 const result=preview.summarize([f('bank.csv','Buchungstag;Auftraggeber;Zahlungspartner;Betrag\n01.11.2026;A;B;-7,50')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
});

test('CSV-Trennzeichen bleiben bei typischen Formaten korrekt',()=>{
 const samples=[
  ['semicolon.csv','Datum;Text;Betrag\n01.11.2026;Markt;-12,50'],
  ['comma.csv','Date,Description,Amount\n2026-11-01,Market,-12.50'],
  ['tab.csv','Datum\tText\tBetrag\n01.11.2026\tMarkt\t-12,50']
 ];
 for(const [name,content] of samples){
  const result=preview.summarize([f(name,content)]);
  assert.equal(result.rejected.length,0,name);
  assert.equal(result.months[0].expenseCents,1250,name);
 }
});
test('CSV-Vorschau enthält Schutz gegen mehrdeutige Trennzeichen',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public-demo/three-month-preview.js'),'utf8');
 assert.match(source,/matches\.length>1/);
 assert.match(source,/CSV-Trennzeichen mehrdeutig/);
});

test('CSV mit unsichtbaren Steuerzeichen wird vollständig zurückgewiesen',()=>{
 for(const control of ['\u0001','\u001b','\u007f']){
  const result=preview.summarize([f('bank.csv','Datum;Text;Betrag\n01.11.2026;Super'+control+'markt;-5,00')]);
  assert.equal(result.files.length,0);
  assert.equal(result.rejected.length,1);
  assert.match(result.rejected[0].reason,/Steuerzeichen/);
 }
});
test('Tabulatoren und reguläre Zeilenenden bleiben als CSV erlaubt',()=>{
 const result=preview.summarize([f('bank.csv','Datum\tText\tBetrag\r\n01.11.2026\tMarkt\t-5,00\r\n')]);
 assert.equal(result.rejected.length,0);
 assert.equal(result.months[0].expenseCents,500);
});

test('Komplett unlesbare CSV nennt Zeile und Anzahl ohne Finanzdaten zu wiederholen',()=>{
 const result=preview.summarize([f('fehler.csv','Datum;Text;Betrag\n31.02.2026;Privater Verwendungszweck;10,00\n30.02.2026;Noch privat;-20,00')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
 assert.match(result.rejected[0].reason,/2 fehlerhafte Zeilen/);
 assert.match(result.rejected[0].reason,/Zeile 2/);
 assert.doesNotMatch(result.rejected[0].reason,/Privater Verwendungszweck|Noch privat/);
});
test('Einzelne unlesbare CSV-Zeile blockiert gültige Buchungen nicht',()=>{
 const result=preview.summarize([f('teilweise.csv','Datum;Text;Betrag\n31.02.2026;Privat;10,00\n01.11.2026;Markt;-5,00')]);
 assert.equal(result.rejected.length,0);
 assert.equal(result.months[0].expenseCents,500);
 assert.equal(result.issues.length,1);
});

test('CSV-Fremdwährungen ohne Klammern nicht als Euro auswerten',()=>{
 for(const heading of ['Betrag USD','Betrag in USD','Umsatz CHF','Amount GBP']){
  const result=preview.summarize([f('fremd.csv','Datum;Text;'+heading+'\n01.11.2026;Test;100,00')]);
  assert.equal(result.files.length,0,heading);
  assert.equal(result.rejected.length,1,heading);
 }
});
test('Explizite Fremdwährung neben Euro-Spalte verhindert automatische Auswahl',()=>{
 const result=preview.summarize([f('gemischt.csv','Datum;Text;Betrag (EUR);Umsatz CHF\n01.11.2026;Test;100,00;99,00')]);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
});

test('CSV: weitere explizite Fremdwährungen verhindern Euro-Auswertung',()=>{
 for(const heading of ['Betrag SEK','Umsatz NOK','Amount PLN','Betrag (DKK)','Betrag in USD','Umsatz ($)']){
  const r=preview.summarize([f('fremd.csv','Datum;Text;'+heading+'\n01.11.2026;Einkauf;10,00')]);
  assert.equal(r.files.length,0,heading);
  assert.equal(r.rejected.length,1,heading);
 }
});

test('CSV: Euro-Spalten ohne Klammern bleiben eindeutig auswertbar',()=>{
 for(const heading of ['Betrag EUR','Betrag in EUR','Betrag €','Umsatz EUR','Umsatz in €','Amount EUR']){
  const r=preview.summarize([f('euro.csv','Datum;Text;'+heading+'\n01.11.2026;Einkauf;-5,00')]);
  assert.equal(r.rejected.length,0,heading);
  assert.equal(r.issues.length,0,heading);
  assert.equal(r.months[0].expenseCents,500,heading);
 }
});
