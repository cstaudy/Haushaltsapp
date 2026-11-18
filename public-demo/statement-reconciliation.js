/* Lokaler, schreibgeschützter Abgleich: importierte CSV-Zeilen sind keine Buchungen. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./fixed-schedule.js'):root.FixedSchedule);if(typeof module==='object'&&module.exports)module.exports=api;else root.StatementReconciliation=api;})(typeof globalThis!=='undefined'?globalThis:this,function(schedule){
'use strict';
function normalize(s){return String(s||'').normalize('NFKC').toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');}
function validIsoDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const timestamp=Date.parse(value+'T12:00:00Z');
 return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===value;
}
function dayDiff(a,b){return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000);}
function reconcile(plans,rows,accountId,month){
 if(!Array.isArray(plans)||!Array.isArray(rows)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Ungültige Abgleichdaten');
 const output=[],used=new Set();
 const eligible=plans.filter(p=>p&&p.scope==='private'&&String(p.sourceAccountId||'')===String(accountId)&&p.sourceAccountId&&Number.isSafeInteger(p.amount)&&p.amount>0);
 // Zuerst alle Kandidaten ermitteln. Eine Abbuchung darf nicht allein wegen
 // der Reihenfolge der Verträge einem von mehreren Plänen zugeordnet werden.
 const forecasts=eligible.map(plan=>{
  const forecast=schedule.expectedInMonth(plan,month);
  const candidates=[];
  if(forecast.known&&forecast.amountCents){
   const label=normalize(plan.label);
   rows.forEach((r,index)=>{
    if(!r||r.accountId!==accountId||!validIsoDate(r.date)||!Number.isSafeInteger(r.amountCents)||r.amountCents>=0)return;
    const desc=normalize(r.description);
    if(!label||!desc||!(desc.includes(label)||label.includes(desc)))return;
    const delta=dayDiff(r.date,forecast.date);
    if(!Number.isFinite(delta)||Math.abs(delta)>7)return;
    candidates.push({index,row:r});
   });
  }
  return {plan,forecast,candidates};
 });
 const claims=new Map();
 forecasts.forEach(item=>item.candidates.forEach(c=>claims.set(c.index,(claims.get(c.index)||0)+1)));
 for(const {plan,forecast,candidates} of forecasts){
  if(!forecast.known){output.push({planId:plan.id,label:plan.label,status:'unknown-date',expectedCents:null,observedCents:null,date:null,readOnly:true});continue;}
  if(!forecast.amountCents)continue;
  if(candidates.length!==1||claims.get(candidates[0].index)>1){
   output.push({planId:plan.id,label:plan.label,status:candidates.length?'ambiguous':'not-found',expectedCents:forecast.amountCents,observedCents:null,date:forecast.date,readOnly:true});continue;
  }
  const found=candidates[0];used.add(found.index);
  output.push({planId:plan.id,label:plan.label,status:-found.row.amountCents===forecast.amountCents?'matched':'amount-differs',expectedCents:forecast.amountCents,observedCents:-found.row.amountCents,date:found.row.date,readOnly:true});
 }
 return {results:output,readOnly:true,unmatchedRows:rows.length-used.size};
}
return {reconcile};
});
