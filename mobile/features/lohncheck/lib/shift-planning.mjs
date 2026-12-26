import {validMonth} from '../core/calendar.mjs';
import {validateShift,saveShift,timeMinutes} from '../core/worklog.mjs';
import {validateSchedule} from '../core/schedule.mjs';

// A create must never overwrite an existing ID; an edit must never recreate a deleted shift.
export function prepareShiftSave(shifts,month,draft,editId,newId){
 if(!Array.isArray(shifts)||!validMonth(month)||typeof draft?.date!=='string'||!draft.date.startsWith(month+'-'))throw Error('Schichtdatum im gewählten Monat eingeben.');
 const editing=editId!==null;
 const id=editing?editId:newId;
 if(typeof id!=='string'||!id.trim())throw Error('Ungültige Schicht-ID.');
 const existing=shifts.filter(s=>s.id===id);
 if(editing?(existing.length!==1||!existing[0].date.startsWith(month+'-')):existing.length!==0)throw Error('Schichtstand geändert. Bitte erneut prüfen.');
 return saveShift(shifts,validateShift({...draft,id}));
}

// Two decimal places are sufficient to round-trip every permitted integer minute.
export function targetHoursText(minutes){
 if(!Number.isSafeInteger(minutes)||minutes<0||minutes>44640)throw Error('Ungültige Sollzeit.');
 return (minutes/60).toFixed(2).replace('.',',');
}

// Calendar warning only: elapsed shift interval touches an absence on its next day.
// Do not allocate breaks, credit time, change payroll totals or infer a legal conflict.
export function overnightAbsenceWarnings(schedule,month,shifts){
 if(!validMonth(month)||!Array.isArray(shifts))throw Error('Ungültiger Planungsmonat.');
 const {absences}=validateSchedule(schedule),warnings=[];
 for(const row of shifts){
  const shift=validateShift(row),start=timeMinutes(shift.start),end=timeMinutes(shift.end);
  if(end===0||end>=start)continue;
  const day=new Date(shift.date+'T00:00:00Z');day.setUTCDate(day.getUTCDate()+1);
  const date=day.toISOString().slice(0,10);
  if(date.startsWith(month+'-')&&Object.hasOwn(absences,date))warnings.push({date,shiftId:shift.id,startedOn:shift.date,absence:absences[date]});
 }
 return warnings.sort((a,b)=>a.date.localeCompare(b.date)||a.shiftId.localeCompare(b.shiftId));
}
