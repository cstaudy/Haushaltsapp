import {validMonth,moveMonth} from './calendar.mjs';
import {validateSalaryProfiles} from './salary-profile.mjs';
import {validateKvProfiles,resolveKvProfile} from './kv-profile.mjs';
import {kvAdvance} from './kv-advance.mjs';

// A profile is a confirmed assumption, not a promise of future payment.
// A possible advancement never changes either the personal or confirmed KV profile.
export function salaryOutlook({salaryProfiles,kvProfiles,start,months=12,anchor=null,advanceConfirmed=false}={}){
 if(!validMonth(start)||!Number.isInteger(months)||months<1||months>24)throw Error('Gültigen Startmonat und 1 bis 24 Monate eingeben.');
 const salaries=validateSalaryProfiles(salaryProfiles),kvs=validateKvProfiles(kvProfiles);
 moveMonth(start,months-1);
 let advance=null;
 if(advanceConfirmed===true){
  if(!validMonth(anchor))throw Error('Bestätigten BG-Nullpunkt eingeben.');
  advance=kvAdvance({profiles:kvs,month:start,anchor,confirmed:true});
 }
 const rows=Array.from({length:months},(_,i)=>{
  const month=moveMonth(start,i),salary=salaries.find(p=>p.from<=month&&month<=p.to),kv=resolveKvProfile(kvs,month);
  const baseCents=salary?.baseCents??null,minimumCents=kv.reference?.minimumCents??null;
  return {month,baseCents,minimumCents,kvStatus:kv.status,group:kv.profile?.group??null,ruleId:kv.reference?.ruleId??null,
   differenceCents:baseCents===null||minimumCents===null?null:baseCents-minimumCents,
   advanceHint:advance?.next?.month===month?{status:advance.status,group:advance.next.group,reference:advance.next.reference}:null};
 });
 const known=rows.filter(r=>r.baseCents!==null),subtotal=known.length?known.reduce((sum,r)=>sum+r.baseCents,0):null;
 return {start,months,rows,knownMonths:known.length,kvMonths:rows.filter(r=>r.minimumCents!==null).length,
  comparableMonths:rows.filter(r=>r.differenceCents!==null).length,knownSubtotalCents:subtotal,
  totalBaseCents:known.length===months?subtotal:null,advance};
}
