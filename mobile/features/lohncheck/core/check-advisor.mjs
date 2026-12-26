import {validMonth} from './calendar.mjs';
import {validateHistory} from './history.mjs';
import {monthAudit} from './month-audit.mjs';
import {profileForMonth} from './salary-profile.mjs';
import {resolveKvProfile} from './kv-profile.mjs';
import {repeatedReview} from './repeated-review.mjs';

// Suggestions only. Never change archived values or infer a legal entitlement.
export function checkAdvisor({month,history,salaryProfiles,kvProfiles,comparableBase=false,comparableKv=false}={}){
 if(!validMonth(month))throw Error('Ungültiger Monat');
 const clean=validateHistory(history),audit=monthAudit(clean,month),profile=profileForMonth(salaryProfiles,month),kv=resolveKvProfile(kvProfiles,month);
 const record=clean.records.find(r=>r.month===month),reported=record?.reported.base??null,base=profile?.baseCents??null,minimum=kv.reference?.minimumCents??null;
 const compare=(left,right,confirmed)=>({left,right,status:left===null||right===null?'missing':confirmed!==true?'unconfirmed':'compared',differenceCents:left===null||right===null||confirmed!==true?null:left-right});
 const personal=compare(base,reported,comparableBase),reference=compare(base,minimum,comparableKv);
 const patterns=repeatedReview({version:1,records:clean.records.filter(r=>r.month<=month)},Number(month.slice(0,4))).patterns.filter(p=>p.months.some(m=>m.month===month));
 const items=[];
 const add=(id,tab,detail)=>items.push({id,tab,detail});
 if(audit.arithmeticReviewCount)add('sums','Archiv','Rechnerische Summenhinweise im archivierten Vergleich prüfen.');
 if(personal.differenceCents!==null&&personal.differenceCents!==0)add('personal','Gehalt','Persönliches Grundlohnprofil und archivierte Grundvergütung abgleichen.');
 if(reference.differenceCents!==null&&reference.differenceCents<0)add('reference','KV','Grundlohnprofil liegt rechnerisch unter der KV-Referenz. Einstufung, Arbeitszeit und Geltungsbereich fachlich prüfen.');
 if(patterns.length)add('patterns','Archiv','Wiederkehrende Abweichungen derselben Position, Richtung und Sollquelle im Jahresarchiv prüfen.');
 if(audit.reviewCount)add('positions','Archiv','Abweichende Positionen einzeln prüfen; Beträge nicht addieren.');
 if(audit.status==='not-recorded')add('archive','Prüfung','Monat noch nicht archiviert; Vergleich erstellen, sobald die Abrechnung vorliegt.');
 else if(audit.missingCount||audit.arithmeticMissingCount||audit.arithmeticNotConfirmed)add('coverage','Prüfung','Fehlende Angaben oder nicht bestätigten Summenumfang ergänzen.');
 if(!profile)add('profile','Gehalt','Persönliches Grundlohnprofil für diesen Monat hinterlegen.');
 if(kv.status!=='reference')add('kv','KV',kv.profile?'Keine passende Lohntabelle verfügbar; keine Ersatzwerte verwenden.':'Optional: zutreffendes KV-Profil hinterlegen.');
 return {month,personal,reference,patterns,items};
}
