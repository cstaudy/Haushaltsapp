'use strict';
// Explicit opt-in composition for isolated V2 recovery. Does not touch UI or stores on import.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4RecoveryComposition=api;})(typeof window!=='undefined'?window:null,function(){
 const NAMES=['manifest','stagingStore','staging','journal','photoAdapter','statementAdapter','householdAdapter','documentBridge','lock','recovery'];
 function create({indexedDB,storage,crypto,locks,modules}={}){
  if(!indexedDB||!storage||!crypto||!locks||!modules||NAMES.some(k=>!modules[k]||typeof modules[k].create!=='function')||!modules.documentsCodec||typeof modules.documentsCodec.encode!=='function')throw Error('Recovery-V2-Abhängigkeiten fehlen');
  const manifestCodec=modules.manifest.create({crypto});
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
  return Object.freeze({
   // Call recover() on application startup BEFORE allowing any data mutation.
   recover:()=>coordinator.recover(),
   // restore() is only safe after startup recovery has completed successfully.
   restore:options=>coordinator.restore(options)
  });
 }
 return Object.freeze({create});
});
