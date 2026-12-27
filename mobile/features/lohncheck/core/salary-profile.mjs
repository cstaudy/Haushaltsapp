import {validMonth} from './calendar.mjs';
import {validateHistory} from './history.mjs';
// Explicit, inclusive month intervals. No inferred salary outside a confirmed period.
export function validateSalaryProfiles(records,legacyOnly=false){
 if(!Array.isArray(records)||records.length>600)throw Error('Ungültige Gehaltsprofile');
 const clean=records.map(r=>{
  const extended=r&&typeof r==='object'&&(Object.hasOwn(r,'nightRateMilliEuro')||Object.hasOwn(r,'overtimeHourlyCents'));
  const keys=['from','to','baseCents',...(extended?['nightRateMilliEuro','overtimeHourlyCents']:[])];
  if(extended&&legacyOnly)throw Error('Erweiterte Profile benötigen Speicherformat 6');
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==keys.length||keys.some(k=>!Object.hasOwn(r,k))||!validMonth(r.from)||!validMonth(r.to)||r.from>r.to||!Number.isSafeInteger(r.baseCents)||r.baseCents<=0||r.baseCents>9999999999)throw Error('Ungültiger Profilzeitraum oder Grundlohn');
  const basic={from:r.from,to:r.to,baseCents:r.baseCents};
  if(!extended)return basic;
  const night=r.nightRateMilliEuro,ot=r.overtimeHourlyCents;
  if(night!==null&&(!Number.isSafeInteger(night)||night<0||night>9999999))throw Error('Ungültiger Nachtzulagensatz');
  if(ot!==null&&(!Number.isSafeInteger(ot)||ot<=0||ot>10000000))throw Error('Ungültiger Überstunden-Grundstundensatz');
  return {...basic,nightRateMilliEuro:night,overtimeHourlyCents:ot};
 }).sort((a,b)=>a.from.localeCompare(b.from));
 if(clean.some((r,i)=>i>0&&clean[i-1].to>=r.from))throw Error('Profilzeiträume überschneiden sich');
 return clean;
}
export function profileForMonth(records,month){if(!validMonth(month))throw Error('Ungültiger Monat');return validateSalaryProfiles(records).find(r=>r.from<=month&&month<=r.to)??null;}
export function putSalaryProfile(records,record,confirmed=false){if(confirmed!==true)throw Error('Grundlohn, Zeitraum und individuelle Sätze bestätigen');return validateSalaryProfiles([...validateSalaryProfiles(records),record]);}
export function removeSalaryProfile(records,from){if(!validMonth(from))throw Error('Ungültiger Monat');return validateSalaryProfiles(records).filter(r=>r.from!==from);}
// A profile is a personal assumption, never a derived KV rate. Missing rates clear old draft values.
export function salaryProfileDraft(records,month){
 const r=profileForMonth(records,month);if(!r)return null;
 return {base:(r.baseCents/100).toFixed(2),rate:r.nightRateMilliEuro==null?'':(r.nightRateMilliEuro/1000).toFixed(3),hourly:r.overtimeHourlyCents==null?'':(r.overtimeHourlyCents/100).toFixed(2)};
}
// Compare only archived reported values for matching calendar months. Separate coverage for each field.
export function compareSalaryYears(history,earlier,later){
 if(!Number.isInteger(earlier)||!Number.isInteger(later)||earlier<1900||later>2199||earlier>=later)throw Error('Zwei unterschiedliche Jahre in aufsteigender Reihenfolge eingeben');
 const records=new Map(validateHistory(history).records.map(r=>[r.month,r.reported]));
 const months=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0'));
 function field(key){
  const rows=months.map(month=>{const before=records.get(`${earlier}-${month}`)?.[key]??null,after=records.get(`${later}-${month}`)?.[key]??null;return {month,before,after,differenceCents:before===null||after===null?null:after-before};});
  const sum=values=>values.length?values.reduce((a,b)=>a+b,0):null;
  const paired=rows.filter(r=>r.differenceCents!==null);
  return {rows,beforeCount:rows.filter(r=>r.before!==null).length,afterCount:rows.filter(r=>r.after!==null).length,pairedCount:paired.length,beforeRecordedCents:sum(rows.map(r=>r.before).filter(v=>v!==null)),afterRecordedCents:sum(rows.map(r=>r.after).filter(v=>v!==null)),pairedBeforeCents:sum(paired.map(r=>r.before)),pairedAfterCents:sum(paired.map(r=>r.after)),differenceCents:sum(paired.map(r=>r.differenceCents))};
 }
 return {earlier,later,base:field('base'),gross:field('gross'),net:field('net')};
}
