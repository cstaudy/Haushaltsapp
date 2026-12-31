import {workedMinutes} from './core.mjs';
export function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d=new Date(date+'T00:00:00Z'); return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===date;
}
export function timeMinutes(t){if(typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error('Ungültige Uhrzeit');const [h,m]=t.split(':').map(Number);return h*60+m;}
export function cents(value){if(typeof value!=='string'||!/^\d{1,8}([,.]\d{1,2})?$/.test(value.trim()))throw Error('Betrag mit maximal zwei Nachkommastellen eingeben');const [a,b='']=value.trim().split(/[,.]/);return Number(a)*100+Number(b.padEnd(2,'0'));}
export function validateShift(s){
 if(!s||typeof s.id!=='string'||!s.id||!validDate(s.date)||!Number.isInteger(s.breakMinutes)||s.breakMinutes<0)throw Error('Ungültige Schichtdaten');
 const startMinute=timeMinutes(s.start),endMinute=timeMinutes(s.end); workedMinutes({startMinute,endMinute,breakMinutes:s.breakMinutes});
 return {id:s.id,date:s.date,start:s.start,end:s.end,breakMinutes:s.breakMinutes};
}
export function interval(s){const x=validateShift(s),start=timeMinutes(x.start),end=timeMinutes(x.end);const day=Date.parse(x.date+'T00:00:00Z')/60000;return [day+start,day+end+(end<start?1440:0)];}
export function saveShift(shifts,shift){const x=validateShift(shift);const [a,b]=interval(x);for(const other of shifts){if(other.id===x.id)continue;const [c,d]=interval(other);if(a<d&&c<b)throw Error('Schichten überschneiden sich');}return [...shifts.filter(s=>s.id!==x.id),x].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));}
export function monthSummary(shifts,month,targetMinutes){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isSafeInteger(targetMinutes)||targetMinutes<0)throw Error('Ungültiger Monat oder Sollzeit');const entries=shifts.filter(s=>s.date.startsWith(month+'-'));const minutes=entries.reduce((n,s)=>{const x=validateShift(s);return n+workedMinutes({startMinute:timeMinutes(x.start),endMinute:timeMinutes(x.end),breakMinutes:x.breakMinutes});},0);return {entries,minutes,targetMinutes,differenceMinutes:minutes-targetMinutes};}
export function decodeLog(raw){const x=JSON.parse(raw);if(!x||x.version!==1||!Array.isArray(x.shifts))throw Error('Unbekanntes Speicherformat');let shifts=[];for(const s of x.shifts){if(shifts.some(t=>t.id===s.id))throw Error('Doppelte ID');shifts=saveShift(shifts,s);}return shifts;}
