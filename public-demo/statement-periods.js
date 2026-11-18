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
  const months=new Map(),issues=[],seen=new Set();
  files.forEach((file,i)=>{
    if(!file||!['csv','pdf'].includes(file.type)||!Array.isArray(file.rows)){issues.push({file:i,reason:'Datei nicht ausgewertet'});return;}
    // PDF muss vorab durch einen separaten, geprüften Extraktor in Zeilen überführt werden.
    file.rows.forEach((row,j)=>{
      const parsed=date(row&&row.date);
      if(!parsed){issues.push({file:i,row:j,reason:'Ungültiges Buchungsdatum'});return;}
      if(typeof row.amountCents!=='number'||!Number.isSafeInteger(row.amountCents)){issues.push({file:i,row:j,reason:'Ungültiger Betrag'});return;}
      const month=parsed.slice(0,7),key=[file.accountId||'',parsed,row.amountCents,String(row.description||'').trim()].join('|');
      if(seen.has(key)){issues.push({file:i,row:j,reason:'Mögliches Duplikat – nicht doppelt gezählt'});return;}
      seen.add(key);
      if(!months.has(month))months.set(month,{month,from:parsed,to:parsed,incomeCents:0,expenseCents:0,count:0});
      const entry=months.get(month);
      if(parsed<entry.from)entry.from=parsed;
      if(parsed>entry.to)entry.to=parsed;
      if(row.amountCents>=0)entry.incomeCents+=row.amountCents;else entry.expenseCents-=row.amountCents;
      entry.count++;
    });
  });
  return {months:Array.from(months.values()).sort((a,b)=>a.month.localeCompare(b.month)),issues,readOnly:true};
}
return {groupStatements,date};
});
