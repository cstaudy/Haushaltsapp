// Safe, local-only text preparation for a future opt-in text-to-speech adapter.
// No microphone, TTS engine, network, database, or automatic speech side effects.
const MAX_LENGTH=220;
const money=cents=>{
 if(!Number.isSafeInteger(cents)||cents<0||cents>999999999)return null;
 return (cents/100).toFixed(2).replace('.',',')+' Euro';
};
const monthLabel=(year,month)=>{
 if(!Number.isInteger(year)||year<1900||year>2100||!Number.isInteger(month)||month<1||month>12)return null;
 return new Intl.DateTimeFormat('de-AT',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
};
// Deliberately exclude merchant, account, household, receipt contents and raw transcripts.
export function prepareVoiceSpeechOutput({kind,metric,year,month,amountCents,confirmed=false,privateDevice=false}={}){
 const deny=reason=>Object.freeze({ok:false,reason});
 if(privateDevice!==true)return deny('privacy_confirmation_required');
 if(kind==='month_summary'){
  if(confirmed!==true)return deny('confirmation_required');
  if(metric!=='income'&&metric!=='expense')return deny('invalid_metric');
  const period=monthLabel(year,month),value=money(amountCents);
  if(!period||value===null)return deny('invalid_summary');
  const text=(metric==='income'?'Deine Einnahmen':'Deine Ausgaben')+' im '+period+' betragen '+value+'.';
  return Object.freeze({ok:true,text:text.slice(0,MAX_LENGTH),sensitive:true,requiresExplicitPlayback:true});
 }
 if(kind==='booking_confirmation'){
  if(confirmed!==true)return deny('confirmation_required');
  const text='Der Buchungsvorschlag wurde geprüft. Bitte kontrolliere die Angaben vor dem Speichern.';
  return Object.freeze({ok:true,text,sensitive:false,requiresExplicitPlayback:true});
 }
 return deny('unsupported_kind');
}
