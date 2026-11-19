'use strict';
// Test-only restore coordinator. No storage adapters are included or wired to the UI.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Restore=api;})(typeof window!=='undefined'?window:null,function(){
 const KEYS=['photos','documents','household'];
 let busy=false;
 async function restore({payload,inspect,adapters}){
  if(busy)throw Error('Wiederherstellung läuft bereits');
  if(typeof inspect!=='function'||!adapters||KEYS.some(k=>!adapters[k]||['snapshot','replace'].some(m=>typeof adapters[k][m]!=='function')))throw Error('Restore-Konfiguration unvollständig');
  busy=true;
  try{
   // Full validation and decoding happen before any storage read or write.
   const prepared=await inspect(payload);
   if(!prepared||!Object.prototype.hasOwnProperty.call(prepared,'data')||!Array.isArray(prepared.archive)||!Array.isArray(prepared.photos)||!Array.isArray(prepared.documents))throw Error('Restore-Daten unvollständig');
   const targets={photos:prepared.photos,documents:prepared.documents,household:{data:prepared.data,archive:prepared.archive}};
   const snapshots={};
   // Snapshot all stores before first write. Any snapshot failure means no writes.
   for(const key of KEYS)snapshots[key]=await adapters[key].snapshot();
   const attempted=[];
   try{
    for(const key of KEYS){attempted.push(key);await adapters[key].replace(targets[key])}
   }catch(error){
    const rollbackErrors=[];
    for(const key of attempted.reverse()){
     try{await adapters[key].replace(snapshots[key])}catch(e){rollbackErrors.push({store:key,error:e})}
    }
    if(rollbackErrors.length){const e=new Error('Wiederherstellung fehlgeschlagen; Rücksetzung unvollständig');e.cause=error;e.rollbackErrors=rollbackErrors;throw e}
    const e=new Error('Wiederherstellung fehlgeschlagen; vorheriger Stand zurückgesetzt');e.cause=error;throw e;
   }
   return {restored:true};
  }finally{busy=false}
 }
 return Object.freeze({restore});
});
