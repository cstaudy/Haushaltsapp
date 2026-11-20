'use strict';
// Explicit opt-in composition for isolated V2 recovery. Does not touch UI or stores on import.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4RecoveryComposition=api;})(typeof window!=='undefined'?window:null,function(){
 const NAMES=['manifest','stagingStore','staging','journal','photoAdapter','statementAdapter','householdAdapter','documentBridge','lock','recovery'];
 function create({indexedDB,storage,crypto,locks,modules}={}){
  if(!indexedDB||!storage||!crypto||!locks||!modules||NAMES.some(k=>!modules[k]||typeof modules[k].create!=='function')||!modules.documentsCodec||typeof modules.documentsCodec.encode!=='function')throw Error('Recovery-V2-Abhängigkeiten fehlen');
  const manifestCodec=modules.manifest.create({crypto,requireDocumentMetadata:true});
  const store=modules.stagingStore.create({indexedDB});
  const staging=modules.staging.create({manifestCodec,store});
  const journal=modules.journal.create({indexedDB});
  const documentBridge=modules.documentBridge.create({documentsCodec:modules.documentsCodec});
  const adapters={
   photos:modules.photoAdapter.create({indexedDB}),
   documents:modules.statementAdapter.create({indexedDB,documentsCodec:modules.documentsCodec}),
   household:modules.householdAdapter.create({storage})
  };
  const lock=modules.lock.create({locks});
  const coordinator=modules.recovery.create({staging,journal,adapters,documentBridge,lock:fn=>lock.run(fn)});
  let ready=false,active=false;
  return Object.freeze({
   async recover(){
    if(active)throw Error('Recovery-V2-Vorgang bereits aktiv');
    active=true;ready=false;
    try{const result=await coordinator.recover();ready=true;return result}
    finally{active=false}
   },
   restore(options){
    if(!ready)throw Error('Recovery-V2-Startprüfung fehlt');
    if(active)throw Error('Recovery-V2-Vorgang bereits aktiv');
    active=true;
    try{return Promise.resolve(coordinator.restore(options)).catch(error=>{ready=false;throw error}).finally(()=>{active=false})}
    catch(error){ready=false;active=false;throw error}
   }
  });
 }
 return Object.freeze({create});
});
