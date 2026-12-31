import {validMonth} from './calendar.mjs';
import {decodeLog,interval} from './worklog.mjs';
import {nightAnalysis} from './night-analysis.mjs';
// Transfer only recorded actual working minutes. Never infer overtime, entitlement or completeness.
// Calendar-month crossing shifts are blocked because existing worklog has only total pause length.
export function monthWorkReference({month,shifts}={}){
 if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat.');
 if(!Array.isArray(shifts))throw Error('Arbeitszeiten fehlen.');
 const clean=decodeLog(JSON.stringify({version:1,shifts}));
 const start=Date.parse(month+'-01T00:00:00Z')/60000;
 const next=new Date(start*60000);next.setUTCMonth(next.getUTCMonth()+1);const end=next.getTime()/60000;
 const selected=clean.filter(s=>{const [a,b]=interval(s);return a<end&&b>start;});
 if(!selected.length)return {month,count:0,workedMinutes:null,blockers:['Keine erfassten Ist-Schichten in diesem Monat.']};
 const blockers=[];let total=0;
 for(const s of selected){const [a,b]=interval(s);if(a<start||b>end){blockers.push(`${s.date} ${s.start}: Schicht über Monatsgrenze; Pausenlage separat prüfen.`);continue;}
 try{total+=nightAnalysis(s).workedMinutes;}catch(e){blockers.push(`${s.date} ${s.start}: ${e.message}`);}}
 return {month,count:selected.length,workedMinutes:blockers.length?null:total,blockers};
}
