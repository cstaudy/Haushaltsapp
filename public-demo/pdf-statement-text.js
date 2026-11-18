/* PDF-Textadapter: verarbeitet ausschließlich bereits lokal extrahierten Klartext.
 * Keine PDF-Binäranalyse, kein OCR, keine Netzwerkverbindung, keine Speicherung.
 */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./csv-preview.js'):root.HaushaltsCsvImport);if(typeof module==='object'&&module.exports)module.exports=api;else root.PdfStatementText=api;})(typeof globalThis!=='undefined'?globalThis:this,function(csv){
'use strict';
const MAX_TEXT=300000,MAX_LINES=3000;
function parseExtractedText(text,accountId){
 if(typeof text!=='string'||!text.trim()||text.length>MAX_TEXT)throw Error('PDF-Text leer oder zu groß');
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 if(lines.length>MAX_LINES)throw Error('PDF-Text enthält zu viele Zeilen');
 const rows=[],issues=[];
 for(let i=0;i<lines.length;i++){
  const line=lines[i].trim();if(!line)continue;
  // Nur eine eindeutig erkennbare Spaltenüberschrift überspringen.
  // Andere Freitexte (auch Kontostände) bleiben sichtbare Prüfhinweise.
  const headerParts=(!line.includes('\t')&&line.split('|').length===3)?line.split('|'):
   (!line.includes('|')&&line.split('\t').length===3)?line.split('\t'):[];
  const header=headerParts.map(x=>x.trim().toLocaleLowerCase('de'));
  // Explizite Fremdwährungen nie stillschweigend als EUR interpretieren.
  // Auch Schreibweisen ohne Klammern und fehlerhafte Datumsüberschriften sperren.
  const amountHeading=header.length===3?header[2]:'';
  const bracketCurrency=/^(?:betrag|umsatz|amount)\s*\(([^)]*)\)$/.exec(amountHeading);
  const suffixCurrency=/^(?:betrag|umsatz|amount)\s+(?:in\s+)?([a-z]{3}|€|\$)$/.exec(amountHeading);
  const declaredCurrency=bracketCurrency?bracketCurrency[1].trim():suffixCurrency?.[1];
  if(declaredCurrency!==undefined&&declaredCurrency!=='eur'&&declaredCurrency!=='€')
   throw Error('PDF-Text enthält eine nicht unterstützte Währungskennzeichnung');
  if(header.length===3&&['datum','buchungsdatum','buchungstag'].includes(header[0])&&
     ['buchungstext','beschreibung','text','verwendungszweck','buchung','empfänger','empfaenger','begünstigter','beguenstigter'].includes(header[1])&&
     ['betrag','betrag (eur)','betrag (€)','betrag eur','betrag in eur','betrag €','betrag in €',
      'umsatz','umsatz (eur)','umsatz (€)','umsatz eur','umsatz in eur','umsatz €','umsatz in €'].includes(header[2]))continue;
  // Nur explizite, tabellarische Textzeilen im Format Datum | Text | Betrag.
  // Freie Fließtexte werden bewusst nicht in Finanzbuchungen umgedeutet.
  // Kopierte Tabellen können entweder senkrechte Striche oder TABs als Spaltentrenner enthalten.
  // Mischformen werden abgelehnt, damit Beträge nicht aus falschen Spalten stammen.
  const pipe=/^(\d{2}[.\/-]\d{2}[.\/-]\d{4}|\d{4}-\d{2}-\d{2}) *\| *([^|\t]{1,200}) *\| *([^|\t]{1,60})$/.exec(line);
  const tab=/^(\d{2}[.\/-]\d{2}[.\/-]\d{4}|\d{4}-\d{2}-\d{2}) *\t *([^|\t]{1,200}) *\t *([^|\t]{1,60})$/.exec(line);
  const match=pipe||tab;
  if(!match){issues.push({line:i+1,reason:'Zeile nicht eindeutig als Buchung lesbar'});continue;}
  const date=csv.parseDate(match[1]),description=match[2].trim(),amountCents=csv.parseAmount(match[3]);
  if(!date||!description||amountCents===null){issues.push({line:i+1,reason:'Datum, Beschreibung oder Betrag ungültig'});continue;}
  rows.push({date,description,amountCents});
 }
 return {type:'pdf',accountId:String(accountId||''),rows,issues,readOnly:true,requiresVerifiedExtraction:true};
}
return {parseExtractedText};
});
