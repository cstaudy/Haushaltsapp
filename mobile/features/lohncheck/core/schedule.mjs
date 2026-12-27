import {validDate,timeMinutes} from './worklog.mjs';
import {workedMinutes} from './core.mjs';
import {validMonth} from './calendar.mjs';
export const absenceLabels={vacation:'Urlaub',sick:'Krankenstand',comp:'Zeitausgleich',other:'Sonstige Abwesenheit'};
export function defaultSchedule(){return {templates:[{id:'F',name:'Früh',start:'06:00',end:'14:00',breakMinutes:30},{id:'S',name:'Spät',start:'14:00',end:'22:00',breakMinutes:30},{id:'N',name:'Nacht',start:'22:00',end:'06:00',breakMinutes:30}],rotation:null,absences:{}};}
function scheduleDate(d){return validDate(d)&&validMonth(d.slice(0,7));}
function templateMinutes(t){return workedMinutes({startMinute:timeMinutes(t.start),endMinute:timeMinutes(t.end),breakMinutes:t.breakMinutes});}
export function validateSchedule(s){
 if(!s||!Array.isArray(s.templates)||s.templates.length>30||!s.absences||typeof s.absences!=='object'||Array.isArray(s.absences))throw Error('Ungültiger Schichtplan');
 const ids=new Set(),templates=s.templates.map(t=>{if(!t||typeof t.id!=='string'||!/^[A-Z0-9]{1,8}$/.test(t.id)||ids.has(t.id)||typeof t.name!=='string'||!t.name.trim()||t.name.length>40||!Number.isInteger(t.breakMinutes))throw Error('Ungültige oder doppelte Schichtvorlage');templateMinutes(t);ids.add(t.id);return {id:t.id,name:t.name.trim(),start:t.start,end:t.end,breakMinutes:t.breakMinutes};});
 let rotation=null;if(s.rotation!==null){const r=s.rotation;if(!r||!scheduleDate(r.anchor)||!Array.isArray(r.sequence)||r.sequence.length<1||r.sequence.length>62||r.sequence.some(x=>x!=='-'&&!ids.has(x)))throw Error('Ungültiges Schichtrad oder unbekanntes Kürzel');rotation={anchor:r.anchor,sequence:[...r.sequence]};}
 const absences={};for(const [date,type] of Object.entries(s.absences)){if(!scheduleDate(date)||!Object.hasOwn(absenceLabels,type))throw Error('Ungültige Abwesenheit');absences[date]=type;}
 return {templates,rotation,absences};
}
export function planDay(schedule,date){if(!scheduleDate(date))throw Error('Ungültiges Datum');const s=validateSchedule(schedule);return planDayValidated(s,date);}
function planDayValidated(s,date){const r=s.rotation;let template=null,code=null;if(r&&date>=r.anchor){const days=(Date.parse(date+'T00:00:00Z')-Date.parse(r.anchor+'T00:00:00Z'))/86400000;code=r.sequence[days%r.sequence.length];template=s.templates.find(t=>t.id===code)??null;}const absence=s.absences[date]??null;return {date,code,template,absence,plannedMinutes:absence||!template?0:templateMinutes(template)};}
export function scheduleMonth(schedule,month,shifts=[]){if(!validMonth(month))throw Error('Ungültiger Monat');const s=validateSchedule(schedule),end=new Date(month+'-01T00:00:00Z');end.setUTCMonth(end.getUTCMonth()+1,0);const days=Array.from({length:end.getUTCDate()},(_,i)=>planDayValidated(s,month+'-'+String(i+1).padStart(2,'0')));let plannedMinutes=0,actualMinutes=0,unplannedMinutes=0;const conflicts=[];for(const d of days){plannedMinutes+=d.plannedMinutes;const actual=shifts.filter(x=>x.date===d.date).reduce((n,x)=>n+templateMinutes(x),0);actualMinutes+=actual;if(d.code!==null&&(d.code==='-'||d.absence))unplannedMinutes+=actual;if(d.absence&&actual>0)conflicts.push(d.date);}return {days,plannedMinutes,actualMinutes,unplannedMinutes,conflicts,hasRotation:!!s.rotation&&days.at(-1).date>=s.rotation.anchor};}
