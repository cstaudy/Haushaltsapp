/* Lokale, schreibgeschützte CSV-Monatsvorschau. Keine Speicherung oder Buchung. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./csv-preview.js'):root.HaushaltsCsvImport,typeof module==='object'&&module.exports?require('./statement-periods.js'):root.StatementPeriods);if(typeof module==='object'&&module.exports)module.exports=api;else root.ThreeMonthPreview=api;})(typeof globalThis!=='undefined'?globalThis:this,function(csv,periods){
'use strict';
const MAX_BYTES=1024*1024;
function matchingHeaders(headers,terms){
 return headers.map((h,i)=>terms.some(t=>t.test(String(h).trim().toLowerCase().replace(/ä/g,'ae').replace(/ü/g,'ue').replace(/ö/g,'oe')))?i:-1).filter(i=>i>=0);
}
function chooseMapping(headers){
 const date=matchingHeaders(headers,[/^buchungsdatum$/,/^buchungstag$/,/^datum$/,/^date$/,/^booking[ ._-]?date$/]);
 const label=matchingHeaders(headers,[/^verwendungszweck$/,/^buchungstext$/,/^buchung(?:sart|sdetails)?$/,/^beschreibung$/,/^text$/,/^description$/,/^empfaenger(?:\/in)?$/,/^beguenstigter(?:\/in)?$/,/^auftraggeber(?:\/in)?$/,/^zahlungspartner(?:\/in)?$/,/^merchant$/]);
 // Ohne Wechselkurs dürfen fremde Währungen nicht als Euro summiert werden.
 const amount=matchingHeaders(headers,[/^(?:betrag|umsatz|amount)(?:\s*\(\s*(?:eur|€)\s*\)|\s+(?:in\s+)?(?:eur|€))?$/]);
 if(headers.some(h=>{
  const value=String(h).trim().toLocaleLowerCase('de');
  const bracket=/^(?:betrag|umsatz|amount)\s*\(([^)]*)\)$/.exec(value);
  const suffix=/^(?:betrag|umsatz|amount)\s+(?:in\s+)?([a-z]{3}|€|\$)$/.exec(value);
  const currency=bracket?bracket[1].trim():suffix?.[1];
  return currency!==undefined&&currency!=='eur'&&currency!=='€';
 }))return null;
 const debit=matchingHeaders(headers,[/^soll(?:betrag)?$/,/^debit$/,/^belastung$/]);
 const credit=matchingHeaders(headers,[/^haben(?:betrag)?$/,/^credit$/,/^gutschrift$/]);
 // Mehrere mögliche Datums-, Text- oder Betragsspalten dürfen nicht stillschweigend
 // per erster Fundstelle entschieden werden. Vorher manuell klären.
 if(date.length!==1||label.length!==1)return null;
 const mode=amount.length===1&&debit.length===0&&credit.length===0?'amount':
  amount.length===0&&debit.length===1&&credit.length===1?'split':null;
 if(!mode)return null;
 const indices=mode==='amount'?[date[0],label[0],amount[0]]:[date[0],label[0],debit[0],credit[0]];
 return new Set(indices).size===indices.length?{date:date[0],label:label[0],amount:amount[0]??-1,debit:debit[0]??-1,credit:credit[0]??-1,mode}:null;
}
function decode(bytes){
 for(const encoding of ['utf-8','windows-1252']){
  try{return csv.decodeCsv(bytes,encoding)}catch{}
 }
 throw Error('Zeichenkodierung nicht unterstützt');
}
function parseFile(file){
 if(!file||!file.name||!/\.csv$/i.test(file.name))throw Error('Keine CSV-Datei');
 if(!(file.bytes instanceof Uint8Array))throw Error('Datei nicht geladen');
 if(file.bytes.length<1||file.bytes.length>MAX_BYTES)throw Error('CSV leer oder größer als 1 MB');
 if(file.bytes.length>=5&&file.bytes[0]===37&&file.bytes[1]===80&&file.bytes[2]===68&&file.bytes[3]===70&&file.bytes[4]===45)throw Error('PDF-Inhalt ist keine CSV-Datei');
 if(file.bytes.some(b=>b===0))throw Error('Binärdatei statt CSV erkannt');
 const content=decode(file.bytes),candidates=[';',',','\t'],matches=[];
 // Unsichtbare Steuerzeichen (außer TAB und Zeilenenden) dürfen keine
 // Buchungsfelder verfälschen oder die Vorschau unbemerkt beeinflussen.
 if(/[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(content))throw Error('CSV enthält unzulässige Steuerzeichen');
 for(const delimiter of candidates){
  try{const table=csv.parseCsv(content,delimiter),mapping=chooseMapping(table.headers);
   if(mapping)matches.push({table,mapping});
  }catch{}
 }
 // Mehrere gültige Trennzeichen dürfen nicht nach Spaltenzahl erraten werden.
 if(matches.length>1)throw Error('CSV-Trennzeichen mehrdeutig; bitte Datei manuell prüfen');
 const best=matches[0];
 if(!best)throw Error('Datum, Buchungstext und Betrag nicht eindeutig zuordenbar; bitte CSV-Spalten manuell prüfen');
 const {table,mapping}=best,rows=[],issues=[];
 table.rows.forEach((fields,index)=>{
  if(fields.length!==table.headers.length){issues.push('Zeile '+(index+2)+': abweichende Spaltenzahl');return;}
  const date=csv.parseDate(fields[mapping.date]),description=String(fields[mapping.label]||'').trim();
  let amount=null;
  if(mapping.mode==='amount')amount=csv.parseAmount(fields[mapping.amount]);
  else{
   const debit=String(fields[mapping.debit]||'').trim(),credit=String(fields[mapping.credit]||'').trim();
   if(Boolean(debit)===Boolean(credit)){issues.push('Zeile '+(index+2)+': Soll/Haben unklar');return;}
   const value=csv.parseAmount(debit||credit);
   // Soll/Haben sind Richtungsfelder: negative Eingaben sind mehrdeutig und werden
   // nicht stillschweigend durch Math.abs in positive Werte umgewandelt.
   if(value===null||value<0){issues.push('Zeile '+(index+2)+': Soll/Haben-Betrag ungültig oder negativ');return;}
   amount=debit?-value:value;
  }
  if(!date||!description||amount===null){issues.push('Zeile '+(index+2)+': Datum, Text oder Betrag unklar');return;}
  rows.push({date,description,amountCents:amount});
 });
 if(!rows.length)throw Error('Keine eindeutig lesbaren Buchungen in CSV-Datei'+(issues.length?' ('+issues.length+' fehlerhafte Zeilen; '+issues[0]+')':''));
 return {type:'csv',accountId:String(file.accountId||''),rows,issues,name:file.name};
}
function qualitySummary(result,selectedCount,unreadableCount=0){
 const parsed=(result.files||[]).reduce((sum,f)=>sum+f.rows,0);
 const counted=(result.months||[]).reduce((sum,m)=>sum+m.count,0);
 const excluded=Math.max(0,parsed-counted);
 // unreadableCount erfasst bereits vor dem Parser verworfene Dateien; rejected
 // erfasst Parser-Fehler in den übergebenen Dateien. Die Mengen sind getrennt.
 const unreadable=(result.rejected||[]).length+unreadableCount;
 const flagged=(result.issues||[]).length;
 return {selected:selectedCount,readable:(result.files||[]).length,unreadable,parsed,counted,excluded,flagged,
  // Ein fehlerfreier Parser-Lauf beweist nicht, dass der Bankauszug vollständig ist.
  noKnownIssues:unreadable===0&&flagged===0&&excluded===0&&counted>0,
  status:unreadable||flagged||excluded?'Unvollständige Vorschau – bitte prüfen':counted?'Keine erkannten Konflikte – Dateivollständigkeit nicht bestätigt':'Keine Buchungen erkannt'};
}
function summarizeExtracted(files,extractor){
 if(!Array.isArray(files)||files.length<1||files.length>3)throw Error('Bitte ein bis drei Dateien auswählen');
 if(typeof extractor!=='function')throw Error('Lokale PDF-Textextraktion fehlt');
 const parsed=[],rejected=[];
 files.forEach(f=>{try{
  if(f&&f.type==='pdf'){
   if(typeof f.extractedText!=='string')throw Error('PDF-Text wurde noch nicht lokal extrahiert');
   const result=extractor(f.extractedText,f.accountId);
   if(!result||!Array.isArray(result.rows)||!result.rows.length){
    const issue=Array.isArray(result?.issues)?result.issues[0]:null;
    const count=Array.isArray(result?.issues)?result.issues.length:0;
    throw Error('Keine eindeutig lesbaren Buchungen im PDF-Text'+(count?' ('+count+' Prüfhinweise; '+(Number.isInteger(issue?.line)?'Zeile '+issue.line+': ':'')+String(issue?.reason||'nicht eindeutig lesbar')+')':''));
   }
   if(result.type!=='pdf'||result.readOnly!==true||result.requiresVerifiedExtraction!==true)throw Error('PDF-Textadapter nicht vertrauenswürdig');
   parsed.push({...result,name:String(f.name||'PDF').slice(0,100)});
  }else parsed.push(parseFile(f));
 }catch(err){rejected.push({name:String(f&&f.name||'Datei').slice(0,100),reason:String(err&&err.message||'Fehler')});}});
 const grouped=parsed.length?periods.groupStatements(parsed):{months:[],issues:[]};
 return {months:grouped.months,issues:[...parsed.flatMap(f=>(f.issues||[]).map(x=>({file:f.name,reason:typeof x==='string'?x:x.reason,line:x.line}))),...grouped.issues.map(x=>({...x,file:parsed[x.file]?.name||x.file}))],files:parsed.map(f=>({name:f.name,rows:f.rows.length,type:f.type})),rejected,readOnly:true};
}
function summarize(files){
 if(!Array.isArray(files)||files.length<1||files.length>3)throw Error('Bitte ein bis drei Dateien auswählen');
 const parsed=[],rejected=[];
 files.forEach(f=>{try{parsed.push(parseFile(f));}catch(err){rejected.push({name:String(f&&f.name||'Datei').slice(0,100),reason:String(err&&err.message||'Unbekannter Fehler')});}});
 const grouped=parsed.length?periods.groupStatements(parsed):{months:[],issues:[]};
 return {months:grouped.months,issues:[...parsed.flatMap(f=>f.issues.map(reason=>({file:f.name,reason}))),...grouped.issues.map(issue=>({...issue,file:parsed[issue.file]?.name||issue.file}))],files:parsed.map(f=>({name:f.name,rows:f.rows.length,accountId:f.accountId})),rejected,readOnly:true};
}
return {chooseMapping,parseFile,summarize,summarizeExtracted,qualitySummary};
});
