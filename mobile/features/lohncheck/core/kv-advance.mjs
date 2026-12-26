import {validMonth,moveMonth} from './calendar.mjs';
import {validDate} from './worklog.mjs';
import {resolveKvProfile} from './kv-profile.mjs';
import {addDeadline} from './deadlines.mjs';
const stagesFor=g=>g==='A'?[0,2,4]:g==='K'?[0,2,4,6,9]:[0,2,4,6,9,12];
const monthsBetween=(a,b)=>(Number(b.slice(0,4))-Number(a.slice(0,4)))*12+Number(b.slice(5))-Number(a.slice(5));
// Planning scenario only: the zero point must already account for credited periods.
// Never derive it from a hire date, never update the profile or assert an IST raise.
export function kvAdvance({profiles,month,anchor,confirmed}={}){
 if(confirmed!==true)throw Error('Anrechnungsbeginn und Standardverlauf ausdrücklich bestätigen.');
 if(!validMonth(month)||!validMonth(anchor)||anchor>month)throw Error('Ungültiger Bezugsmonat oder BG-Nullpunkt.');
 const active=resolveKvProfile(profiles,month);
 if(!active.profile)throw Error('Kein bestätigtes KV-Profil im Bezugsmonat.');
 const {family,group}=active.profile;
 if(family!=='metallindustrie')throw Error('Vorrückungsassistent derzeit nur für metalltechnische Industrie.');
 if(!active.reference)throw Error('Keine gültige Lohnordnung im Bezugsmonat.');
 const [letter,stageText]=group.split('-'),stages=stagesFor(letter),stage=Number(stageText);
 const elapsed=monthsBetween(anchor,month),expected=stages.filter(y=>y*12<=elapsed).at(-1);
 if(expected!==stage)throw Error('BG-Nullpunkt und bestätigte Vorrückungsstufe widersprechen einander.');
 const next=stages[stages.indexOf(stage)+1];
 if(next===undefined)return {status:'final-stage',family,group,month,anchor,next:null};
 const nextMonth=moveMonth(anchor,next*12),targetGroup=letter+'-'+next;
 const target=resolveKvProfile([{from:nextMonth,to:nextMonth,family,group:targetGroup}],nextMonth).reference;
 const baseline=resolveKvProfile([{from:nextMonth,to:nextMonth,family,group}],nextMonth).reference;
 const nextProfile=resolveKvProfile(profiles,nextMonth).profile;
 const conflict=profiles.some(p=>p.to>month&&p.from<=nextMonth&&(p.family!==family||(p.group!==group&&!(p.from===nextMonth&&p.group===targetGroup))));
 return {status:conflict?'profile-conflict':target&&baseline?'reference':'no-future-rule',family,group,month,anchor,next:{month:nextMonth,date:nextMonth+'-01',group:targetGroup,years:next,profileCovered:!!nextProfile,reference:conflict||!target||!baseline?null:{ruleId:target.ruleId,minimumCents:target.minimumCents,previousStageCents:baseline.minimumCents,differenceCents:target.minimumCents-baseline.minimumCents,wageSource:target.wageSource}}};
}
export function addAdvanceReminder(rows,input,{id,confirmed,today}={}){
 if(confirmed!==true)throw Error('Persönlichen Prüftermin ausdrücklich bestätigen.');
 if(!validDate(today)||!validMonth(today.slice(0,7)))throw Error('Ungültiges Tagesdatum.');
 const result=kvAdvance(input),next=result.next;
 if(!next||result.status==='profile-conflict'||next.date<today)throw Error('Kein zukünftiger widerspruchsfreier Prüftermin.');
 const title='Mögliche KV-Vorrückung prüfen';
 if(rows.some(r=>r.title===title&&r.due===next.date))throw Error('Prüftermin bereits vorhanden.');
 return addDeadline(rows,{id,month:next.month,due:next.date,title,basis:'Persönlicher Prüftermin: Szenario metalltechnische Industrie, '+result.group+' → '+next.group+'. Kein rechtlicher Fristtermin.',status:'open'},true);
}
