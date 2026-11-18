/* Lokale, schreibgeschützte Fixkostenvorschläge aus bereits geprüften Buchungen. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RecurringSuggestions=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function validDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const d=new Date(value+'T12:00:00Z');return Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==value?null:value;}
function normalize(value){return String(value||'').normalize('NFKC').toLocaleLowerCase('de').replace(/\b(?:rechnung|beleg|referenz|ref|nr|nummer)\s*[:#-]?\s*[a-z0-9-]+\b/gi,' ').replace(/\b\d{4,}\b/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');}
function month(date){return date.slice(0,7);}
function detect(rows){
 if(!Array.isArray(rows))throw Error('Buchungen müssen als Liste vorliegen');
 const groups=new Map(),issues=[];
 rows.forEach((r,index)=>{
  const date=validDate(r?.date),amount=r?.amountCents,accountId=String(r?.accountId||'').trim(),description=normalize(r?.description);
  if(!date||!Number.isSafeInteger(amount)||!accountId||!description){issues.push({index,reason:'Buchung unvollständig oder ungültig'});return;}
  if(amount>=0)return;
  const key=JSON.stringify([accountId,description]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({date,month:month(date),amountCents:amount,description:String(r.description).slice(0,120),accountId});
 });
 const suggestions=[];
 for(const records of groups.values()){
  const byMonth=new Map();
  for(const r of records){if(!byMonth.has(r.month))byMonth.set(r.month,[]);byMonth.get(r.month).push(r);}
  // Mehrere gleiche Zahlungen im selben Monat sind kein verlässlicher Einzelvertrag.
  if([...byMonth.values()].some(a=>a.length!==1)){issues.push({reason:'Mehrfachabbuchungen im Monat – manuell prüfen',accountId:records[0].accountId});continue;}
  const sorted=[...records].sort((a,b)=>a.date.localeCompare(b.date));
  if(sorted.length<2)continue;
  let consecutive=true;
  for(let i=1;i<sorted.length;i++){
   const [y,m]=sorted[i-1].month.split('-').map(Number);
   const next=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
   if(sorted[i].month!==next){consecutive=false;break;}
  }
  if(!consecutive)continue;
  const amounts=sorted.map(r=>-r.amountCents);
  const days=sorted.map(r=>Number(r.date.slice(8)));
  const range=Math.max(...days)-Math.min(...days);
  const sameAmount=amounts.every(x=>x===amounts[0]);
  // Uneinheitliche Beträge oder Buchungstage bleiben Hinweise, keine Gewissheit.
  suggestions.push({accountId:sorted[0].accountId,description:sorted[0].description,observedMonths:sorted.map(r=>r.month),observedDates:sorted.map(r=>r.date),lastAmountCents:amounts.at(-1),amountStable:sameAmount,bookingDayWindow:range,likelyMonthly:range<=7,confidence:sorted.length>=3&&sameAmount&&range<=4?'higher':'review',status:'pending',requiresConfirmation:true,readOnly:true});
 }
 return {suggestions,issues,readOnly:true};
}
return {detect};
});
