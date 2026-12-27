import {validMonth} from './calendar.mjs';
import {validDate,decodeLog,interval} from './worklog.mjs';
import {validateSchedule,scheduleMonth} from './schedule.mjs';
import {nightAnalysis} from './night-analysis.mjs';

// Read-only scenario: recorded and planned shifts are distinct, never inferred entitlements.
export function forecastRate(value){
 if(typeof value!=='string'||!/^\d{1,4}([,.]\d{1,3})?$/.test(value.trim()))throw Error('Zulagensatz in Euro mit höchstens drei Nachkommastellen eingeben.');
 const [a,b='']=value.trim().split(/[,.]/);return Number(a)*1000+Number(b.padEnd(3,'0'));
}
export function forecastWork({month,asOf,shifts,schedule}={}){
 if(!validMonth(month)||!validDate(asOf)||!validMonth(asOf.slice(0,7)))throw Error('Monat und Stichtag prüfen.');
 if(month<asOf.slice(0,7))throw Error('Für vergangene Monate das Prüfarchiv verwenden.');
 if(!Array.isArray(shifts))throw Error('Arbeitszeiten fehlen.');
 const clean=decodeLog(JSON.stringify({version:1,shifts})),plan=validateSchedule(schedule);
 const start=Date.parse(month+'-01T00:00:00Z')/60000;
 const next=new Date(start*60000);next.setUTCMonth(next.getUTCMonth()+1);const end=next.getTime()/60000;
 const actual=[],future=[],actualIssues=[],planIssues=[];
 const cutoffEnd=Date.parse(asOf+'T00:00:00Z')/60000+1440;
 const selected=clean.filter(s=>{const [a,b]=interval(s);return a<end&&b>start;});
 const add=(list,issues,s)=>{const [a,b]=interval(s);if(a<start||b>end){issues.push(`${s.date}: Schicht über Monatsgrenze.`);return;}try{list.push({...nightAnalysis(s),date:s.date});}catch(e){issues.push(`${s.date}: ${e.message}`);}};
 for(const s of selected){if(s.date>asOf){actualIssues.push(`${s.date}: Ist-Eintrag nach Stichtag.`);continue;}if(interval(s)[1]>cutoffEnd){actualIssues.push(`${s.date}: Ist-Schicht reicht über Stichtag.`);continue;}add(actual,actualIssues,s);}
 // Include preceding planned shift to catch unallocated work spilling into month; not a current-day plan.
 const days=scheduleMonth(plan,month).days.filter(d=>d.date>asOf);
 if(days.length&&(!plan.rotation||plan.rotation.anchor>days[0].date))planIssues.push('Schichtrad deckt nicht alle zukünftigen Tage ab.');
 const plannedShifts=days.filter(d=>d.template&&!d.absence).map(d=>({id:'plan-'+d.date,date:d.date,start:d.template.start,end:d.template.end,breakMinutes:d.template.breakMinutes}));
 if(month>asOf.slice(0,7)){
  const prev=new Date(start*60000-86400000).toISOString().slice(0,10);
  // Use same rotation calculation for prior date when within supported date range.
  if(validMonth(prev.slice(0,7))&&prev>asOf){const d=scheduleMonth(plan,prev.slice(0,7)).days.at(-1);if(d.template&&!d.absence){const s={id:'prior',date:d.date,start:d.template.start,end:d.template.end,breakMinutes:d.template.breakMinutes};if(interval(s)[1]>start)planIssues.push(`${prev}: geplante Schicht aus Vormonat.`);}}
 }
 for(let i=0;i<plannedShifts.length;i++){
  const s=plannedShifts[i],[a,b]=interval(s);
  if(clean.some(x=>{const [c,d]=interval(x);return a<d&&c<b;})||plannedShifts.slice(0,i).some(x=>{const [c,d]=interval(x);return a<d&&c<b;}))planIssues.push(`${s.date}: geplante Schicht überschneidet sich mit anderer Schicht.`);
  add(future,planIssues,s);
 }
 const totals=(list,issues,hasEvidence)=>({count:list.length,workedMinutes:issues.length||!hasEvidence?null:list.reduce((n,x)=>n+x.workedMinutes,0),nightMinMinutes:issues.length||!hasEvidence?null:list.reduce((n,x)=>n+x.nightMinMinutes,0),nightMaxMinutes:issues.length||!hasEvidence?null:list.reduce((n,x)=>n+x.nightMaxMinutes,0),issues});
 return {month,asOf,actual:totals(actual,actualIssues,actual.length>0),planned:totals(future,planIssues,true),futureDays:days.length,todayExcludedFromPlan:month===asOf.slice(0,7),absenceDays:days.filter(d=>d.absence).length};
}
function forecastInt(n,max,label){if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Ungültig: '+label);return n;}
export function grossForecast(input){
 const work=forecastWork(input),base=forecastInt(input.baseCents,9999999999,'Monatsgrundlohn'),rate=forecastInt(input.rateMilliEuro,9999999,'Zulagensatz');
 if(!base||input.confirmed!==true)throw Error('Positiven Monatsgrundlohn und Szenarioannahmen bestätigen.');
 const amount=n=>Number((BigInt(n)*BigInt(rate)+300n)/600n);
 const range=x=>x.nightMinMinutes===null?null:{minCents:amount(x.nightMinMinutes),maxCents:amount(x.nightMaxMinutes)};
 const actual=range(work.actual),planned=range(work.planned);
 // No known actual shifts is not a confirmed zero. Only for a strictly future month with no entries may past contribution be zero.
 const noActualExpected=input.month>input.asOf.slice(0,7)&&work.actual.count===0&&!work.actual.issues.length;
 const a=actual??(noActualExpected?{minCents:0,maxCents:0}:null);
 // Sum minutes before rounding the single hypothetical monthly allowance.
 const combined=a&&planned?{minCents:base+amount((work.actual.nightMinMinutes??0)+work.planned.nightMinMinutes),maxCents:base+amount((work.actual.nightMaxMinutes??0)+work.planned.nightMaxMinutes)}:null;
 return {work,baseCents:base,actualAllowance:actual,plannedAllowance:planned,scenarioGross:combined,annualBaseOnlyCents:base*12};
}
