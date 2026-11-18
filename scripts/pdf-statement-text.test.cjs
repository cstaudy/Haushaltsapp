'use strict';const test=require('node:test'),assert=require('node:assert/strict');const pdf=require('../public-demo/pdf-statement-text.js');const periods=require('../public-demo/statement-periods.js');const preview=require('../public-demo/three-month-preview.js');
test('Bereits extrahierte eindeutige PDF-Textzeilen nach Buchungsdatum gruppieren',()=>{
 const r=pdf.parseExtractedText('31.10.2026 | Gehalt | 2.000,00\n01.11.2026 | Einkauf | -30,00','privat');
 assert.equal(r.rows.length,2);assert.equal(r.accountId,'privat');
 const m=periods.groupStatements([r]).months;assert.deepEqual(m.map(x=>x.month),['2026-10','2026-11']);assert.equal(m[0].incomeCents,200000);
});
test('Fließtext, unklare Zahlen und falsche Daten werden nicht als Buchung gewertet',()=>{
 const r=pdf.parseExtractedText('Kontostand am 01.11.2026: 1.000,00\n31.02.2026 | Ungültig | -1,00\n01.11.2026 | Buchung | 12EUR34');
 assert.equal(r.rows.length,0);assert.equal(r.issues.length,3);
});
test('Grenzen und Eingabeformate werden strikt geprüft',()=>{assert.throws(()=>pdf.parseExtractedText(''));assert.throws(()=>pdf.parseExtractedText('a'.repeat(300001)));assert.throws(()=>pdf.parseExtractedText('x\n'.repeat(3001)));});

test('Bereits extrahierte PDF-Zeilen und CSV in einer Monatsübersicht kombinieren',()=>{const preview=require('../public-demo/three-month-preview.js');const csvFile={name:'okt.csv',bytes:new TextEncoder().encode('Datum;Text;Betrag\n15.10.2026;Bus;-2,00')};const result=preview.summarizeExtracted([csvFile,{name:'nov.pdf',type:'pdf',extractedText:'02.11.2026 | Lohn | 100,00'}],pdf.parseExtractedText);assert.deepEqual(result.months.map(x=>x.month),['2026-10','2026-11']);assert.equal(result.months[1].incomeCents,10000);});

test('PDF-Text ohne gültige Buchung gilt als nicht auswertbar',()=>{
 const r=preview.summarizeExtracted([{type:'pdf',name:'leer.pdf',extractedText:'Nur Überschrift'}],pdf.parseExtractedText);
 assert.equal(r.files.length,0);
 assert.equal(r.months.length,0);
 assert.equal(r.rejected.length,1);
 assert.match(r.rejected[0].reason,/Keine eindeutig/);
});
test('Ungeprüfter PDF-Textadapter wird nicht akzeptiert',()=>{
 const r=preview.summarizeExtracted([{type:'pdf',name:'auszug.pdf',extractedText:'Beispiel'}],()=>({type:'pdf',rows:[{date:'2026-11-01',amountCents:100,description:'Test'}]}));
 assert.equal(r.files.length,0);
 assert.equal(r.rejected.length,1);
 assert.match(r.rejected[0].reason,/nicht vertrauenswürdig/);
});

test('Kopierte PDF-Tabellen mit TAB-Spalten werden strikt ausgewertet',()=>{
 const result=pdf.parseExtractedText('01.11.2026\tBäckerei\t-4,50\n02.11.2026\tGehalt\t1.200,00');
 assert.equal(result.rows.length,2);
 assert.equal(result.rows[0].amountCents,-450);
 assert.equal(result.rows[1].amountCents,120000);
 assert.equal(result.issues.length,0);
});
test('Gemischte und unklare PDF-Spaltentrenner werden nicht geraten',()=>{
 const result=pdf.parseExtractedText('01.11.2026 | Laden\t-4,50\n02.11.2026\tLaden | -4,50');
 assert.equal(result.rows.length,0);
 assert.equal(result.issues.length,2);
});

test('Eindeutige Tabellenköpfe werden nicht als Fehler gezählt',()=>{
 const result=pdf.parseExtractedText('Buchungsdatum | Buchungstext | Betrag (EUR)\n01.11.2026 | Einkauf | -12,50\nDatum\tBeschreibung\tBetrag\n02.11.2026\tGehalt\t100,00');
 assert.equal(result.rows.length,2);
 assert.equal(result.issues.length,0);
 assert.equal(result.rows[0].amountCents,-1250);
});
test('Ähnliche, aber unklare Tabellenköpfe bleiben Prüfhinweise',()=>{
 const result=pdf.parseExtractedText('Valutadatum | Buchungstext | Betrag\nKontostand | Beschreibung | Betrag\n01.11.2026 | Einkauf | -5,00');
 assert.equal(result.rows.length,1);
 assert.equal(result.issues.length,2);
});

test('Versteckte TABs neben Pipe-Trennern werden abgewiesen',()=>{
 const result=pdf.parseExtractedText('01.11.2026\t| Laden | -4,50\n02.11.2026 | Laden\t| -5,00\n03.11.2026 | Laden |\t-6,00');
 assert.equal(result.rows.length,0);
 assert.equal(result.issues.length,3);
});

test('Gemischte PDF-Tabellenüberschriften werden als Prüfhinweis angezeigt',()=>{
 const result=pdf.parseExtractedText('Datum | Beschreibung\tBetrag\nBuchungsdatum\tBuchungstext | Betrag (EUR)\n01.11.2026 | Test | -2,00');
 assert.equal(result.rows.length,1);
 assert.equal(result.issues.length,2);
 assert.deepEqual(result.issues.map(i=>i.line),[1,2]);
});

test('Umsatz als eindeutig beschriftete Betragsspalte wird erkannt',()=>{
 const result=pdf.parseExtractedText('Buchungstag | Verwendungszweck | Umsatz (EUR)\n30.11.2026 | Lebensmittel | -18,20\nDatum\tText\tUmsatz\n01.12.2026\tLohn\t2.000,00');
 assert.equal(result.rows.length,2);
 assert.equal(result.issues.length,0);
 assert.equal(result.rows[0].amountCents,-1820);
 assert.equal(result.rows[1].amountCents,200000);
});
test('Valutadatum bleibt trotz Umsatz-Überschrift ungeeignet',()=>{
 const result=pdf.parseExtractedText('Valutadatum | Verwendungszweck | Umsatz\n01.12.2026 | Test | -1,00');
 assert.equal(result.rows.length,1);
 assert.equal(result.issues.length,1);
});

test('Empfänger, Begünstigter und Buchung als eindeutige Textüberschriften',()=>{
 const result=pdf.parseExtractedText('Datum | Empfänger | Betrag\n01.11.2026 | Markt | -2,00\nBuchungstag\tBegünstigter\tUmsatz (EUR)\n02.11.2026\tMiete\t-400,00\nBuchungsdatum | Buchung | Betrag (€)\n03.11.2026 | Lohn | 800,00');
 assert.equal(result.rows.length,3);
 assert.equal(result.issues.length,0);
 assert.deepEqual(result.rows.map(r=>r.amountCents),[-200,-40000,80000]);
});
test('Unklare Kontostandsüberschriften werden nicht als Buchungen interpretiert',()=>{
 const result=pdf.parseExtractedText('Datum | Kontostand | Betrag\n01.11.2026 | Markt | -2,00');
 assert.equal(result.rows.length,1);
 assert.equal(result.issues.length,1);
});

test('Vollständig unlesbarer PDF-Text zeigt erste Problemzeile ohne Finanztext',()=>{
 const result=preview.summarizeExtracted([{type:'pdf',name:'auszug.pdf',extractedText:'31.02.2026 | Privater Zahlungspartner | -5,00\n30.02.2026 | Privat | 10,00'}],pdf.parseExtractedText);
 assert.equal(result.files.length,0);
 assert.equal(result.rejected.length,1);
 assert.match(result.rejected[0].reason,/2 Prüfhinweise/);
 assert.match(result.rejected[0].reason,/Zeile 1/);
 assert.doesNotMatch(result.rejected[0].reason,/Privater Zahlungspartner/);
});

test('PDF-Text mit ausdrücklich fremder Währung wird nicht als Euro gezählt',()=>{
 for(const header of ['Betrag (USD)','Umsatz (CHF)','Amount (GBP)']){
  assert.throws(()=>pdf.parseExtractedText('Datum | Text | '+header+'\n01.11.2026 | Markt | 10,00'),/Währungskennzeichnung/,header);
  const result=preview.summarizeExtracted([{type:'pdf',name:'auszug.pdf',extractedText:'Datum | Text | '+header+'\n01.11.2026 | Markt | 10,00'}],pdf.parseExtractedText);
  assert.equal(result.files.length,0,header);
  assert.equal(result.rejected.length,1,header);
 }
});
test('Euro-Spalten im PDF-Text bleiben weiterhin gültig',()=>{
 for(const header of ['Betrag (EUR)','Betrag (€)','Umsatz (EUR)','Umsatz (€)']){
  const result=pdf.parseExtractedText('Datum | Text | '+header+'\n01.11.2026 | Markt | -10,00');
  assert.equal(result.rows.length,1,header);
  assert.equal(result.issues.length,0,header);
 }
});

test('PDF-Text: Fremdwährungen ohne Klammern nicht als Euro auswerten',()=>{
 for(const heading of ['Betrag USD','Betrag in USD','Umsatz CHF','Amount GBP','Betrag SEK','Umsatz ($)']){
  const extracted='Datum | Beschreibung | '+heading+'\n01.11.2026 | Einkauf | 10,00';
  assert.throws(()=>pdf.parseExtractedText(extracted),/Währungskennzeichnung/,heading);
  const r=preview.summarizeExtracted([{type:'pdf',name:'test.pdf',extractedText:extracted}],pdf.parseExtractedText);
  assert.equal(r.files.length,0,heading);
  assert.equal(r.rejected.length,1,heading);
 }
});

test('PDF-Text: Fremdwährung auch bei unklarem Datums-Kopf sperren',()=>{
 const extracted='Valutadatum\tBeschreibung\tBetrag (CHF)\n01.11.2026\tEinkauf\t10,00';
 assert.throws(()=>pdf.parseExtractedText(extracted),/Währungskennzeichnung/);
});

test('PDF-Text: explizite EUR-Angaben bleiben auswertbar',()=>{
 for(const heading of ['Betrag (EUR)','Betrag (€)','Betrag EUR','Betrag in EUR']){
  const r=pdf.parseExtractedText('Datum | Text | '+heading+'\n01.11.2026 | Einkauf | -10,00');
  assert.equal(r.rows.length,1,heading);
  assert.equal(r.rows[0].amountCents,-1000,heading);
  assert.equal(r.issues.length,0,heading);
 }
});

test('PDF-Text: EUR-Umsatzspalten mit Währungszusatz bleiben fehlerfrei',()=>{
 for(const heading of ['Umsatz EUR','Umsatz in EUR','Umsatz €','Umsatz in €','Betrag €','Betrag in €']){
  const r=pdf.parseExtractedText('Buchungstag\tBeschreibung\t'+heading+'\n02.11.2026\tMarkt\t-3,50');
  assert.equal(r.rows.length,1,heading);
  assert.equal(r.issues.length,0,heading);
  assert.equal(r.rows[0].amountCents,-350,heading);
 }
});
