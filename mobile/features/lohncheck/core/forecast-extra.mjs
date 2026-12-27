import {grossForecast} from './forecast.mjs';
import {overtimeReference} from './shift-detail.mjs';

// All amounts in cents. No tax, entitlement or extrapolation engine.
function scenarioAmount(n,label,max=9999999999){
 if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Ungültig oder unbekannt: '+label);
 return n;
}
export function forecastMinutes(value){
 if(typeof value!=='string'||!/^\d{1,5}$/.test(value.trim()))throw Error('Überstundenminuten ausdrücklich als ganze Zahl eingeben (auch 0).');
 return scenarioAmount(Number(value), 'Überstundenminuten',44640);
}
export function extendedGrossForecast(input){
 if(input?.overtimeConfirmed!==true)throw Error('Auszahlung und zusätzliche Zuschläge ausdrücklich bestätigen.');
 const r=grossForecast(input);
 const hourlyCents=scenarioAmount(input.hourlyCents,'Überstunden-Grundstundensatz',10000000);
 if(!hourlyCents)throw Error('Positiven Überstunden-Grundstundensatz eingeben.');
 const calc=(part,counts,allowFutureZero=false)=>{
  const minutes50=scenarioAmount(counts?.minutes50,'50-%-Minuten',44640),minutes100=scenarioAmount(counts?.minutes100,'100-%-Minuten',44640);
  const worked=part.workedMinutes??(allowFutureZero?0:null);
  if(worked===null)return null;
  return overtimeReference({confirmed:true,workedMinutes:worked,minutes50,minutes100,hourlyCents});
 };
 const futureZero=input.month>input.asOf.slice(0,7)&&r.work.actual.count===0&&!r.work.actual.issues.length;
 const actualOvertime=calc(r.work.actual,input.actualOvertime,futureZero),plannedOvertime=calc(r.work.planned,input.plannedOvertime);
 const overtimeCents=actualOvertime&&plannedOvertime?actualOvertime.totalCents+plannedOvertime.totalCents:null;
 const extendedGross=r.scenarioGross&&overtimeCents!==null?{minCents:r.scenarioGross.minCents+overtimeCents,maxCents:r.scenarioGross.maxCents+overtimeCents}:null;
 return {...r,actualOvertime,plannedOvertime,overtimeCents,extendedGross};
}
export function annualGrossScenario(input={}){
 if(input.confirmed!==true)throw Error('Jahresannahmen ausdrücklich bestätigen.');
 const base=scenarioAmount(input.baseCents,'Monatsgrundlohn');
 if(!base)throw Error('Positiven Monatsgrundlohn eingeben.');
 const special13Cents=scenarioAmount(input.special13Cents,'13. Bezug'),special14Cents=scenarioAmount(input.special14Cents,'14. Bezug');
 const variableMinCents=scenarioAmount(input.variableMinCents,'Jahreszulagen Untergrenze'),variableMaxCents=scenarioAmount(input.variableMaxCents,'Jahreszulagen Obergrenze');
 if(variableMinCents>variableMaxCents)throw Error('Untergrenze darf Obergrenze nicht überschreiten.');
 const annualBaseCents=base*12,specialCents=special13Cents+special14Cents;
 return {annualBaseCents,special13Cents,special14Cents,specialCents,variableMinCents,variableMaxCents,annualGross:{minCents:annualBaseCents+specialCents+variableMinCents,maxCents:annualBaseCents+specialCents+variableMaxCents}};
}
