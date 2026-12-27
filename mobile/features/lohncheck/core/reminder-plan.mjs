import {deadlineOverview} from './deadlines.mjs';
// Date-only preview, not scheduled notifications or legal deadline calculation.
export function reminderPlan(rows,asOf,leadDays=7){
 if(!Number.isInteger(leadDays)||leadDays<0||leadDays>30)throw Error('Vorlauf muss zwischen 0 und 30 Tagen liegen');
 return deadlineOverview(rows,asOf).filter(r=>r.status==='open'&&r.days>=0).map(r=>{
 const planned=new Date(Date.parse(r.due+'T00:00:00Z')-leadDays*86400000).toISOString().slice(0,10);
 return {id:r.id,due:r.due,remindOn:planned<asOf?asOf:planned,leadDays,title:r.title};
 }).sort((a,b)=>a.remindOn.localeCompare(b.remindOn)||a.due.localeCompare(b.due)||a.id.localeCompare(b.id));
}
