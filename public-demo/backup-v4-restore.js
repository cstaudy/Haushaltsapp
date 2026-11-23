'use strict';
// Test-only restore coordinator. No storage adapters are included or wired to the UI.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Restore=api;})(typeof window!=='undefined'?window:null,function(){
 const CORE_KEYS=['photos','documents','household'];
 let busy=false;
 async function restore({payload,inspect,adapters}){
  if(busy)throw Error('Wiederherstellung läuft bereits');
  if(typeof inspect!=='function'||!adapters||CORE_KEYS.some(k=>!adapters[k]||['snapshot','replace'].some(m=>typeof adapters[k][m]!=='function')))throw Error('Restore-Konfiguration unvollständig');
  busy=true;
  try{
   const prepared=await inspect(payload);
   if(!prepared||!Object.prototype.hasOwnProperty.call(prepared,'data')||!Array.isArray(prepared.archive)||!Array.isArray(prepared.photos)||!Array.isArray(prepared.documents))throw Error('Restore-Daten unvollständig');
   const keys=CORE_KEYS.slice();
   const targets={photos:prepared.photos,documents:prepared.documents,household:{data:prepared.data,archive:prepared.archive}};
   for(const optional of ['outbox','conflicts'])if(Object.prototype.hasOwnProperty.call(prepared,optional)){if(!Array.isArray(prepared[optional])||!adapters[optional]||['snapshot','replace'].some(m=>typeof adapters[optional][m]!=='function'))throw Error('Restore-Konfiguration unvollständig');keys.splice(keys.length-1,0,optional);targets[optional]=prepared[optional]}
   const snapshots={};
   for(const key of keys)snapshots[key]=await adapters[key].snapshot();
   const attempted=[];
   try{
    for(const key of keys){attempted.push(key);await adapters[key].replace(targets[key])}
   }catch(error){
    const rollbackErrors=[];
    for(const key of attempted.reverse()){try{await adapters[key].replace(snapshots[key])}catch(e){rollbackErrors.push({store:key,error:e})}}
    if(rollbackErrors.length){const e=new Error('Wiederherstellung fehlgeschlagen; Rücksetzung unvollständig');e.cause=error;e.rollbackErrors=rollbackErrors;throw e}
    const e=new Error('Wiederherstellung fehlgeschlagen; vorheriger Stand zurückgesetzt');e.cause=error;throw e;
   }
   return {restored:true};
  }finally{busy=false}
 }
 return Object.freeze({restore});
});