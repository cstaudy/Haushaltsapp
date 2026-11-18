/* Reine, schreibgeschützte Zuordnung von maximal drei Kontoauszügen. Keine Speicherung. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StatementPeriods=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function date(value){
  if(typeof value!=='string')return null;
  const s=value.trim(),m=/^(\d{2})[.\/-](\d{2})[.\/-](\d{4})$/.exec(s);
  const iso=m?m[3]+'-'+m[2]+'-'+m[1]:s;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return null;
  const d=new Date(iso+'T12:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===iso?iso:null;
}
function groupStatements(files){
  if(!Array.isArray(files)||files.length<1||files.length>3)throw Error('Bitte ein bis drei Monatsdateien auswählen.');
  const months=new Map(),issues=[],candidates=[],seen=new Map();
  files.forEach((file,i)=>{
    if(!file||!['csv','pdf'].includes(file.type)||!Array.isArray(file.rows)){issues.push({file:i,reason:'Datei nicht ausgewertet'});return;}
    // PDF muss vorab durch einen separaten, geprüften Extraktor in Zeilen überführt werden.
    file.rows.forEach((row,j)=>{
      const parsed=date(row&&row.date);
      if(!parsed){issues.push({file:i,row:j,reason:'Ungültiges Buchungsdatum'});return;}
      if(typeof row.amountCents!=='number'||!Number.isSafeInteger(row.amountCents)){issues.push({file:i,row:j,reason:'Ungültiger Betrag'});return;}
      // Ohne eindeutigen Buchungstext ist weder die Zuordnung noch ein sicherer
      // Dublettenabgleich möglich. Keine unbeschriebenen Umsätze summieren.
      if(typeof row.description!=='string'||!row.description.trim()||row.description.trim().length>200){
        issues.push({file:i,row:j,reason:'Buchungstext fehlt oder ist zu lang'});return;
      }
      const month=parsed.slice(0,7),key=JSON.stringify([String(file.accountId||''),parsed,row.amountCents,row.description.trim()]);
      const candidate={file:i,row:j,month,date:parsed,amount:row.amountCents,key};
      candidates.push(candidate);
      if(!seen.has(key))seen.set(key,[]);
      seen.get(key).push(candidate);
    });
  });
  // Bei identischen Buchungen ohne Bank-Umsatz-ID lässt sich nicht feststellen,
  // ob eine Wiederholung echt oder ein doppelter Export ist. Keine davon stillschweigend zählen.
  candidates.forEach(c=>{
    if(seen.get(c.key).length>1){issues.push({file:c.file,row:c.row,reason:'Mehrdeutige identische Buchung – nicht in Summe enthalten'});return;}
    const entry=months.get(c.month)||{month:c.month,from:c.date,to:c.date,incomeCents:0,expenseCents:0,count:0};
    const field=c.amount>=0?'incomeCents':'expenseCents';
    const increment=Math.abs(c.amount);
    if(!Number.isSafeInteger(increment)||!Number.isSafeInteger(entry[field]+increment)){
      issues.push({file:c.file,row:c.row,reason:'Monatssumme würde sicheren Zahlenbereich überschreiten – nicht gezählt'});
      return;
    }
    entry[field]+=increment;
    months.set(c.month,entry);
    if(c.date<entry.from)entry.from=c.date;
    if(c.date>entry.to)entry.to=c.date;
    entry.count++;
  });
  return {months:Array.from(months.values()).sort((a,b)=>a.month.localeCompare(b.month)),issues,readOnly:true};
}
return {groupStatements,date};
});
