'use strict';
// Isolated crash-recovery coordinator. No browser adapters or UI wiring.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Recovery=api;})(typeof window!=='undefined'?window:null,function(){
 const KEYS=['photos','documents','household'];let busy=false;
 const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function check(adapters,journal){if(!adapters||KEYS.some(k=>!adapters[k]||typeof adapters[k].snapshot!=='function'||typeof adapters[k].replace!=='function')||!journal||['read','save','clear'].some(k=>typeof journal[k]!=='function'))throw Error('Recovery-Konfiguration unvollständig')}
 function validRecord(r){return r&&Object.getPrototypeOf(r)===Object.prototype&&r.version===1&&r.status==='pending'&&r.snapshots&&Object.getPrototypeOf(r.snapshots)===Object.prototype&&KEYS.every(k=>hasOwn(r.snapshots,k)&&r.snapshots[k]!==undefined)&&Array.isArray(r.snapshots.photos)&&Array.isArray(r.snapshots.documents)&&r.snapshots.household&&Object.getPrototypeOf(r.snapshots.household)===Object.prototype&&hasOwn(r.snapshots.household,'data')&&hasOwn(r.snapshots.household,'archive')&&r.snapshots.household.data!==undefined&&Array.isArray(r.snapshots.household.archive)}
 async function locked(fn,lock){if(busy)throw Error('Recovery-Vorgang läuft bereits');busy=true;try{if(lock!==undefined&&(!lock||typeof lock.run!=='function'))throw Error('Recovery-Sperre ungültig');return lock?await lock.run(fn):await fn()}finally{busy=false}}
 async function rollback(record,adapters,journal){
  const errors=[];
  for(const key of [...KEYS].reverse())try{await adapters[key].replace(record.snapshots[key])}catch(error){errors.push({store:key,error})}
  if(errors.length){const e=new Error('Rücksetzung unvollständig: Journal bleibt erhalten');e.rollbackErrors=errors;throw e}
  await journal.clear();return {recovered:true};
 }
 async function recover({adapters,journal,lock}){return locked(async()=>{
  check(adapters,journal);const record=await journal.read();
  if(record==null)return {recovered:false};
  if(!validRecord(record))throw Error('Unbekanntes Recovery-Journal: keine Änderungen vorgenommen');
  return rollback(record,adapters,journal);
 },lock)}
 async function restore({payload,inspect,adapters,journal,lock}){return locked(async()=>{
  check(adapters,journal);if(typeof inspect!=='function')throw Error('Backup-Prüfung fehlt');
  if(await journal.read()!=null)throw Error('Offenes Recovery-Journal: zuerst Rücksetzung ausführen');
  const prepared=await inspect(payload);
  if(!prepared||!hasOwn(prepared,'data')||!Array.isArray(prepared.archive)||!Array.isArray(prepared.photos)||!Array.isArray(prepared.documents))throw Error('Restore-Daten unvollständig');
  const targets={photos:prepared.photos,documents:prepared.documents,household:{data:prepared.data,archive:prepared.archive}},snapshots={};
  for(const key of KEYS)snapshots[key]=await adapters[key].snapshot();
  const record={version:1,status:'pending',snapshots};
  await journal.save(record); // Adapter must commit durably before resolving.
  try{
   for(const key of KEYS)await adapters[key].replace(targets[key]);
   await journal.clear();return {restored:true};
  }catch(error){
   try{await rollback(record,adapters,journal)}catch(recoveryError){recoveryError.cause=error;throw recoveryError}
   const e=new Error('Wiederherstellung fehlgeschlagen; alter Stand zurückgesetzt');e.cause=error;throw e;
  }
 },lock)}
 return Object.freeze({restore,recover});
});
