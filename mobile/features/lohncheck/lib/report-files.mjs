import {payrollReportPdf,annualReviewPdf} from '../core/report-pdf.mjs';
const allowed=active=>typeof active==='function'&&active()===true;
// One outstanding consent and one running share across monthly/yearly/text reports.
export function createReportExportGate(){
 let pending=null,running=null;
 return {
  offer(active){if(running!==null||!allowed(active)||running!==null)return null;pending=Object.freeze({});return pending;},
  cancel(token){if(token!==null&&pending===token)pending=null;},
  async run(token,active,action){
   if(token===null||pending!==token||running!==null||!allowed(active)||pending!==token||running!==null)return false;
   pending=null;running=token;
   const valid=()=>running===token&&allowed(active)&&running===token;
   try{if(!valid())return false;return await action(valid);}finally{running=null;}
  }
 };
}
// Explicit unencrypted export; never start sharing after consent/session revocation.
async function exportPdf(generate,io,active){
 if(!allowed(active))return false;
 const bytes=generate();
 try{
  const available=await io.available();
  if(!allowed(active))return false;
  if(available!==true)throw Error('Dateifreigabe auf diesem Gerät nicht verfügbar.');
  const file=await io.create();
  try{
   if(!allowed(active))return false;
   await file.write(bytes);
   if(!allowed(active))return false;
   const size=await file.size();
   if(!allowed(active))return false;
   if(size!==bytes.length)throw Error('PDF-Dateigröße stimmt nicht überein.');
   const stored=await file.readBytes();
   try{
    if(!allowed(active))return false;
    if(!(stored instanceof Uint8Array)||stored.length!==bytes.length||!stored.every((v,i)=>v===bytes[i]))throw Error('PDF-Datei stimmt nicht mit dem erzeugten Prüfbericht überein.');
    const finalSize=await file.size();
    if(!allowed(active))return false;
    if(finalSize!==size)throw Error('PDF-Datei wurde verändert.');
    await io.share(file.uri);return true;
   }finally{if(stored instanceof Uint8Array)stored.fill(0);}
  }finally{
   try{await file.remove();}catch{throw Error('Temporäre unverschlüsselte PDF-Datei konnte nicht entfernt werden.');}
  }
 }finally{bytes.fill(0);}
}
export function exportReportPdf(record,io,active=()=>false){return exportPdf(()=>payrollReportPdf(record),io,active);}
export function exportAnnualPdf(history,year,io,active=()=>false){return exportPdf(()=>annualReviewPdf(history,year),io,active);}
