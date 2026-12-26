import {validMonth,validateTargets} from './calendar.mjs';
import {monthWorkReference} from './month-work-reference.mjs';
import {validateHistory} from './history.mjs';
import {monthAudit} from './month-audit.mjs';
import {deadlineOverview} from './deadlines.mjs';

// Read-only projection. Missing data is never represented as a confirmed zero.
export function salaryDashboard({month,asOf,shifts,targets,history,deadlines}={}){
 if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');
 const cleanHistory=validateHistory(history),cleanTargets=validateTargets(targets);
 const work=monthWorkReference({month,shifts}),audit=monthAudit(cleanHistory,month);
 const record=cleanHistory.records.find(r=>r.month===month);
 const targetMinutes=cleanTargets[month]??null;
 const urgent=deadlineOverview(deadlines,asOf).filter(r=>['past','today','soon'].includes(r.indicator));
 const year=month.slice(0,4);
 const months=Array.from({length:12},(_,i)=>{
  const m=year+'-'+String(i+1).padStart(2,'0');
  const a=monthAudit({version:1,records:cleanHistory.records.filter(r=>r.month===m)},m);
  return {month:m,status:a.status,netDifferenceCents:a.netDifferenceCents};
 });
 return {month,work:{count:work.count,minutes:work.workedMinutes,targetMinutes,differenceMinutes:work.workedMinutes===null||targetMinutes===null?null:work.workedMinutes-targetMinutes,blockers:work.blockers},pay:{reportedGrossCents:record?.reported.gross??null,reportedNetCents:record?.reported.net??null,expectedNetCents:record?.expected.net??null,netDifferenceCents:audit.netDifferenceCents,status:audit.status,reviewCount:audit.reviewCount,arithmeticReviewCount:audit.arithmeticReviewCount,missingCount:audit.missingCount},urgent:{count:urgent.length,overdue:urgent.filter(r=>r.indicator==='past').length,items:urgent.slice(0,3).map(({id,title,due,month,indicator})=>({id,title,due,month,indicator}))},months};
}
// Product proposal, deliberately NOT an entitlement system. Safety/data access never paywalled.
export const productConcept=Object.freeze({
 basic:Object.freeze(['Arbeitszeit und Schichtplan','Manuelle Gehaltsprüfung','Archiv und Datenzugriff','Verschlüsselte Backups und Wiederherstellung','Sicherheitsfunktionen und persönliche Fristen']),
 premium:Object.freeze(['Erweiterte KV-Assistenten','Komfortable Serienauswertungen','Erweiterte Gehaltsprognosen','Erweiterte Berichtsgestaltung']),
 billingEnabled:false
});
