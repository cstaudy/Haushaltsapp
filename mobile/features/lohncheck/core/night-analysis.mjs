import {validDate,timeMinutes} from './worklog.mjs';
// Wall-clock model. Austrian clock-change nights are rejected, not silently approximated.
function lastSunday(year,month){const d=new Date(Date.UTC(year,month,0));return d.getUTCDate()-d.getUTCDay();}
export function nightAnalysis({date,start,end,breakMinutes}){
 if(!validDate(date)||!Number.isSafeInteger(breakMinutes)||breakMinutes<0)throw Error('Datum und Pausenminuten prüfen.');
 const a=timeMinutes(start),b0=timeMinutes(end);if(a===b0)throw Error('Gleiche Start- und Endzeit ist mehrdeutig.');const b=b0+(b0<a?1440:0),duration=b-a;
 if(breakMinutes>duration)throw Error('Pause länger als Schicht.');
 const day=new Date(date+'T00:00:00Z');
 for(let offset=0;offset<=1;offset++){const d=new Date(day.getTime()+offset*86400000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1;const changed=(m===3||m===10)&&d.getUTCDate()===lastSunday(y,m);if(changed&&a<offset*1440+180&&b>offset*1440+120)throw Error('Zeitumstellungsnacht: tatsächliche Dauer separat prüfen.');}
 const overlap=(x,y)=>Math.max(0,Math.min(b,y)-Math.max(a,x));
 const nightWindowMinutes=overlap(0,360)+overlap(1320,1800)+overlap(2760,3240);
 const dayWindowMinutes=duration-nightWindowMinutes;
 return {durationMinutes:duration,workedMinutes:duration-breakMinutes,nightWindowMinutes,nightMinMinutes:Math.max(0,nightWindowMinutes-breakMinutes),nightMaxMinutes:nightWindowMinutes-Math.max(0,breakMinutes-dayWindowMinutes),overnight:b0<a};
}
