import {validMonth,validateTargets} from './calendar.mjs';
import {profileForMonth} from './salary-profile.mjs';
import {resolveKvProfile} from './kv-profile.mjs';
import {validateSchedule} from './schedule.mjs';
import {monthWorkReference} from './month-work-reference.mjs';
import {monthAudit} from './month-audit.mjs';

// Read-only orientation for one month. Recorded is not complete, correct or legally verified.
export function monthGuide({month,shifts,targets,schedule,history,salaryProfiles,kvProfiles}={}){
 if(!validMonth(month))throw Error('Ungültiger Abrechnungsmonat');
 const base=profileForMonth(salaryProfiles,month),kv=resolveKvProfile(kvProfiles,month),plan=validateSchedule(schedule),goal=validateTargets(targets),work=monthWorkReference({month,shifts}),audit=monthAudit(history,month);
 const row=(id,label,tab,status,detail,optional=false)=>({id,label,tab,status,detail,optional});
 const rows=[
  row('base','Grundlohn hinterlegen','Gehalt',base?'recorded':'open',base?'Gültiges persönliches Profil vorhanden.':'Kein Grundlohnprofil für diesen Monat.'),
  row('kv','KV-Einstufung prüfen','KV',kv.status==='reference'?'recorded':kv.profile?'review':'open',kv.status==='reference'?'Hinterlegte Referenz vorhanden; Einstufung selbst prüfen.':kv.profile?'Profil vorhanden, aber keine passende Referenz.':'Kein persönliches KV-Profil.',true),
  row('target','Sollstunden erfassen','Arbeitszeit',Object.hasOwn(goal,month)?'recorded':'open',Object.hasOwn(goal,month)?'Monatliche Sollzeit gespeichert.':'Sollzeit noch nicht gespeichert.'),
  row('plan','Schichtplanung einrichten','Plan',plan.rotation&&plan.rotation.anchor<=month+'-01'?'recorded':'open',plan.rotation&&plan.rotation.anchor<=month+'-01'?'Schichtrad ab Monatsbeginn vorhanden.':plan.rotation&&plan.rotation.anchor.startsWith(month+'-')?'Schichtrad beginnt erst im laufenden Monat.':'Kein Schichtrad ab Monatsbeginn.',true),
  row('work','Ist-Schichten erfassen','Arbeitszeit',work.count===0?'open':work.blockers.length?'review':'recorded',work.count===0?'Keine erfassten Ist-Schichten.':work.blockers.length?'Erfasste Schichten mit offenen Zeitfragen.':'Ist-Schichten vorhanden; Vollständigkeit selbst prüfen.'),
  row('pay','Lohnzettel vergleichen',audit.status==='review'?'Archiv':'Prüfung',audit.status==='review'?'review':audit.status==='compared'?'recorded':'open',audit.status==='review'?'Archiv enthält rechnerische Abweichungen.':audit.status==='compared'?'Archivierter Vergleich vorhanden; keine Anspruchsbestätigung.':audit.status==='incomplete'?'Archivierter Vergleich noch unvollständig.':'Noch kein archivierter Vergleich.')
 ];
 const next=rows.find(r=>r.status==='review'&&!r.optional)??rows.find(r=>r.status==='open'&&!r.optional)??rows.find(r=>r.status==='review')??null;
 return {month,rows,next};
}
