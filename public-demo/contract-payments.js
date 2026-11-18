/* Vertragssicht: nur gespeicherte, explizit zugeordnete Buchungen. Keine Feiertagsbehauptungen. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./fixed-schedule.js'):root.FixedSchedule,typeof module==='object'&&module.exports?require('./contract-history.js'):root.ContractHistory);if(typeof module==='object'&&module.exports)module.exports=api;else root.ContractPayments=api;})(typeof globalThis!=='undefined'?globalThis:this,function(schedule,history){
'use strict';
const validMonth=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const validDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number);if(y<1||m<1||m>12||d<1)return false;const leap=y%4===0&&(y%100!==0||y%400===0);const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];return d<=days[m-1];};
const daysBetween=(a,b)=>Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000);
const shiftMonth=(month,delta)=>{const [y,m]=month.split('-').map(Number),n=y*12+m-1+delta;return Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0');};
function assignmentIssues(plans,entries,manual={}){
 const issues=[];
 for(const [entryId,assignment] of Object.entries(manual||{})){
  const plan=plans.find(x=>String(x.id)===String(assignment?.fixedId));
  const entry=entries.find(x=>String(x.id)===entryId);
  let reason='';
  if(!plan)reason='contract-missing';
  else if(!entry)reason='entry-missing';
  else if(entry.type!=='expense'||String(entry.fixedId||'')!==String(plan.id))reason='link-changed';
  else if(!validMonth(assignment?.month)||!validDate(entry.date))reason='date-invalid';
  else {
   const expected=schedule.expectedInMonth(history.effectivePlan(plan,assignment.month),assignment.month);
   if(!expected.known||!expected.date||!expected.amountCents)reason='due-changed';
   else if(!Number.isSafeInteger(entry.amount)||entry.amount!==expected.amountCents)reason='amount-changed';
   else if(entry.date.slice(0,7)===assignment.month||Math.abs(daysBetween(entry.date,expected.date))>7)reason='date-changed';
  }
  if(reason)issues.push({entryId,fixedId:assignment?.fixedId,month:assignment?.month,reason});
 }
 return issues;
}
function timeline(plan,entries,throughMonth,count=6,manual={}){
 if(!validMonth(throughMonth)||!Number.isInteger(count)||count<1||count>24||!Array.isArray(entries))throw Error('Ungültiger Zeitraum');
 const months=Array.from({length:count},(_,i)=>shiftMonth(throughMonth,-i));
 const linked=entries.filter(e=>e&&e.type==='expense'&&String(e.fixedId||'')===String(plan.id)&&validDate(e.date)&&Number.isSafeInteger(e.amount)&&e.amount>=0);
 const used=new Set();
 const invalid=new Set(assignmentIssues([plan],entries,manual).map(x=>x.entryId));
 const manualAssignments=Object.fromEntries(Object.entries(manual||{}).filter(([id,a])=>String(a?.fixedId)!==String(plan.id)||!invalid.has(id)));
 // Auch bei einer Einzelmonatsansicht dürfen gültig anderswo zugeordnete Zahlungen
 // nicht erneut im Buchungsmonat erscheinen.
 linked.forEach((e,i)=>{const a=manualAssignments[String(e.id)];if(a&&String(a.fixedId)===String(plan.id)&&!months.includes(a.month))used.add(i);});
 const records=months.map(month=>{const expected=schedule.expectedInMonth(history.effectivePlan(plan,month),month);return {month,expected,assigned:[]};});
 // Manuell bestätigte Zuordnung ist vorrangig und nur für bestehende, passende Buchungen gültig.
 for(const record of records){
  linked.forEach((e,i)=>{const assignment=manualAssignments[String(e.id)];if(assignment&&String(assignment.fixedId)===String(plan.id)&&assignment.month===record.month&&!used.has(i)){record.assigned.push(e);used.add(i);record.manual=true;}});
 }
 // Nur am Monatswechsel darf eine bereits zugeordnete Zahlung einem anderen Soll-Monat
 // zugeordnet werden. Betrag muss exakt passen; keine Annahmen über Bankarbeitstage.
 for(const record of records){
  const {expected,month}=record;
  if(!expected.known||!expected.amountCents||!expected.date||record.manual)continue;
  // Eine passende Zahlung im Fälligkeitsmonat hat Vorrang vor allen
  // benachbarten Kandidaten; diese dürfen keinen falschen Mehrdeutig-Status auslösen.
  const own=linked.some((e,i)=>!used.has(i)&&e.date.slice(0,7)===month&&e.amount===expected.amountCents);
  if(own)continue;
  const candidates=linked.map((e,i)=>({e,i,delta:daysBetween(e.date,expected.date)})).filter(x=>!used.has(x.i)&&x.e.amount===expected.amountCents&&Math.abs(x.delta)<=7&&x.e.date.slice(0,7)!==month);
  if(candidates.length===1){
   const candidate=candidates[0];
   record.assigned.push(candidate.e);used.add(candidate.i);record.shifted=true;
  }else if(candidates.length>1)record.ambiguous=true;
 }
 for(const record of records){
  linked.forEach((e,i)=>{if(!used.has(i)&&e.date.slice(0,7)===record.month){record.assigned.push(e);used.add(i);}});
 }
 return records.map(({month,expected,assigned,shifted,ambiguous,manual})=>{
  const paidCents=assigned.reduce((sum,e)=>sum+e.amount,0);
  const status=!expected.known?'unknown-date':ambiguous?'ambiguous':expected.amountCents===0?(assigned.length?'unexpected-payment':'no-payment-due'):!assigned.length?'unconfirmed':paidCents===expected.amountCents?'matched':'amount-differs';
  return {month,status,expectedCents:expected.known?expected.amountCents:null,paidCents,linkedCount:assigned.length,shifted:Boolean(shifted),manual:Boolean(manual),readOnly:true};
 });
}
function summary(plan,entries,month,manual={}){return timeline(plan,entries,month,1,manual)[0];}
function candidates(plan,entries,month,manual={}){
 if(!validMonth(month))throw Error('Ungültiger Monat');
 const expected=schedule.expectedInMonth(history.effectivePlan(plan,month),month);
 if(!expected.known||!expected.date||!expected.amountCents)return [];
 const invalid=new Set(assignmentIssues([plan],entries,manual).map(x=>x.entryId));
 return entries.filter(e=>e&&e.id!=null&&e.type==='expense'&&String(e.fixedId||'')===String(plan.id)&&validDate(e.date)&&e.date.slice(0,7)!==month&&Number.isSafeInteger(e.amount)&&e.amount===expected.amountCents&&Math.abs(daysBetween(e.date,expected.date))<=7&&(!manual[String(e.id)]||invalid.has(String(e.id))||manual[String(e.id)].month===month)).map(e=>({id:e.id,date:e.date,amount:e.amount,label:e.label}));
}
return {summary,timeline,candidates,assignmentIssues};
});
