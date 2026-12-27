import {timeMinutes,validDate,cents} from './worklog.mjs';
import {nightAnalysis} from './night-analysis.mjs';
// Calendar dates only, not statutory rest periods. 2026 and 2027 verified scope.
export const HOLIDAYS_AT_2026=Object.freeze(['01-01','01-06','04-06','05-01','05-14','05-25','06-04','08-15','10-26','11-01','12-08','12-25','12-26'].map(d=>'2026-'+d));
export const HOLIDAYS_AT_2027=Object.freeze(['01-01','01-06','03-29','05-01','05-06','05-17','05-27','08-15','10-26','11-01','12-08','12-25','12-26'].map(d=>'2027-'+d));
export const HOLIDAYS_AT=Object.freeze([...HOLIDAYS_AT_2026,...HOLIDAYS_AT_2027]);
export function parsePauseIntervals(text){
 if(typeof text!=='string'||text.length>500)throw Error('Pausenformat ungültig.');
 if(!text.trim())return [];
 return text.split(',').map(p=>{const m=/^\s*(\d{1,4})\s*-\s*(\d{1,4})\s*$/.exec(p);if(!m)throw Error('Pausen als Minuten nach Schichtbeginn eingeben, z.B. 120-150.');return {from:Number(m[1]),to:Number(m[2])};});
}
export function detailedShift({date,start,end,breakMinutes,pauses}){
 const basic=nightAnalysis({date,start,end,breakMinutes});
 if(!Array.isArray(pauses)||pauses.length>48)throw Error('Pausenliste ungültig.');
 const a=timeMinutes(start),duration=basic.durationMinutes;
 const list=pauses.map(p=>{if(!p||!Number.isSafeInteger(p.from)||!Number.isSafeInteger(p.to)||p.from<0||p.to<=p.from||p.to>duration)throw Error('Pause außerhalb der Schicht oder ungültig.');return {from:p.from,to:p.to};}).sort((x,y)=>x.from-y.from);
 let previous=0,total=0;for(const p of list){if(p.from<previous)throw Error('Pausen überschneiden sich.');previous=p.to;total+=p.to-p.from;}
 if(total!==breakMinutes)throw Error('Summe der Pausenintervalle entspricht nicht der angegebenen Pausendauer.');
 const midnight=Date.parse(date+'T00:00:00Z');
 const lastDay=new Date(midnight+Math.floor((a+duration-1)/1440)*86400000).toISOString().slice(0,10);
 if(date<'2026-01-01'||lastDay>'2027-12-31')throw Error('Kalenderanalyse nur für 2026 und 2027; außerhalb des geprüften Zeitraums.');
 const days={};let night=0,sunday=0,holiday=0,sundayHoliday=0,worked=0;
 let pauseIndex=0;
 for(let t=0;t<duration;t++){
  while(pauseIndex<list.length&&list[pauseIndex].to<=t)pauseIndex++;
  if(pauseIndex<list.length&&list[pauseIndex].from<=t)continue;
  const clock=(a+t)%1440,d=new Date(midnight+Math.floor((a+t)/1440)*86400000),key=d.toISOString().slice(0,10),n=clock<360||clock>=1320,s=d.getUTCDay()===0,h=HOLIDAYS_AT.includes(key);
  days[key]??={date:key,workedMinutes:0,nightMinutes:0,sunday:s,holiday:h};days[key].workedMinutes++;if(n){night++;days[key].nightMinutes++;}if(s)sunday++;if(h)holiday++;if(s&&h)sundayHoliday++;worked++;
 }
 return {workedMinutes:worked,nightMinutes:night,sundayMinutes:sunday,holidayMinutes:holiday,sundayHolidayMinutes:sundayHoliday,weekendHolidayUnionMinutes:sunday+holiday-sundayHoliday,days:Object.values(days)};
}
function otInt(n,max){if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Ungültige Minuten oder Beträge.');return n;}
export function overtimeReference({confirmed,workedMinutes,minutes50,minutes100,hourlyCents,reportedCents=null}){
 if(confirmed!==true)throw Error('Auszahlung, Stundensatz und Zuschlagseinstufung ausdrücklich bestätigen.');
 for(const n of [workedMinutes,minutes50,minutes100])otInt(n,44640);otInt(hourlyCents,10000000);if(hourlyCents===0)throw Error('Positiven Überstunden-Grundstundensatz eingeben.');if(minutes50+minutes100>workedMinutes)throw Error('Überstunden überschreiten die bestätigte Arbeitszeit.');if(reportedCents!==null)otInt(reportedCents,9999999999);
 const round=(m,f)=>Number((BigInt(m)*BigInt(hourlyCents)*BigInt(f)+60n)/120n);
 const rows=[[50,minutes50],[100,minutes100]].map(([percent,minutes])=>({percent,minutes,baseCents:round(minutes,2),premiumCents:round(minutes,percent===50?1:2)}));
 const baseCents=rows.reduce((s,r)=>s+r.baseCents,0),premiumCents=rows.reduce((s,r)=>s+r.premiumCents,0),totalCents=baseCents+premiumCents;
 return {rows,baseCents,premiumCents,totalCents,reportedCents,differenceCents:reportedCents===null?null:totalCents-reportedCents};
}
