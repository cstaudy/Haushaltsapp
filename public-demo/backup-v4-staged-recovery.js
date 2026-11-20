'use strict';
// Isolated V2 crash-safe orchestration contract. No production adapters or UI wiring.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4StagedRecovery=api;})(typeof window!=='undefined'?window:null,function(){
 const KEYS=['photos','documents','household'],ID=/^[A-Za-z0-9_-]{1,128}$/;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function create({staging,journal,adapters,lock,documentBridge}={}){
  if(!staging||['stage','load','clear','discard'].some(k=>typeof staging[k]!=='function')||!journal||['read','save','transition','clear'].some(k=>typeof journal[k]!=='function')||!adapters||KEYS.some(k=>!adapters[k]||['snapshot','replace'].some(m=>typeof adapters[k][m]!=='function'))||typeof lock!=='function')throw Error('Recovery-V2-Konfiguration unvollständig');
  if(documentBridge&&['toStage','fromStage'].some(k=>typeof documentBridge[k]!=='function'))throw Error('Dokumentenbrücke unvollständig');
  function valid(r){return r&&r.version===2&&['pending','cleanup'].includes(r.status)&&typeof r.id==='string'&&ID.test(r.id)&&r.snapshots&&KEYS.every(k=>own(r.snapshots,k))}
  async function rollback(r){
   // Do not touch any production store if binary recovery bytes are missing or corrupt.
   const binary=await staging.load(r.id);
   const oldDocuments=documentBridge?await documentBridge.fromStage(binary.documents):binary.documents;
   const errors=[];
   for(const key of [...KEYS].reverse()){
    try{await adapters[key].replace(key==='household'?r.snapshots.household:key==='documents'?oldDocuments:binary[key])}
    catch(error){errors.push({store:key,error})}
   }
   if(errors.length){const error=Error('Recovery-V2-Rücksetzung unvollständig; Journal bleibt erhalten');error.rollbackErrors=errors;throw error}
   await journal.transition(r.id,'cleanup');
   await staging.discard(r.id);
   await journal.clear();
   return {recovered:true};
  }
  async function recover(){return lock(async()=>{
   const r=await journal.read();
   if(r==null)return {recovered:false};
   if(!valid(r))throw Error('Unbekanntes Recovery-V2-Journal');
   if(r.status==='cleanup'){await staging.discard(r.id);await journal.clear();return {recovered:false,cleaned:true}}
   return rollback(r);
  })}
  async function restore({id,payload,inspect}={}){return lock(async()=>{
   if(typeof id!=='string'||!ID.test(id)||typeof inspect!=='function')throw Error('Ungültiger Restore-Aufruf');
   if(await journal.read()!=null)throw Error('Offenes Recovery-Journal');
   const target=await inspect(payload);
   if(!target||!own(target,'household')||!Array.isArray(target.photos)||!Array.isArray(target.documents))throw Error('Ungültige Restore-Daten');
   const snapshots={};
   for(const key of KEYS)snapshots[key]=await adapters[key].snapshot();
   // Adapter contract is intentionally strict: binary snapshots must already
   // be normalized to {id, blob}; production document records use {id, file}
   // and therefore require a separately tested conversion adapter.
   for(const key of ['photos',...(documentBridge?[]:['documents'])]){
    if(!Array.isArray(snapshots[key])||snapshots[key].some(x=>!x||!Object.prototype.hasOwnProperty.call(x,'id')||!x.blob||typeof x.blob.arrayBuffer!=='function'))
     throw Error('Binär-Snapshot-Adapter nicht kompatibel');
   }
   const stagedDocuments=documentBridge?await documentBridge.toStage(snapshots.documents):snapshots.documents;
   if(documentBridge&&(!Array.isArray(stagedDocuments)||stagedDocuments.some(x=>!x||!x.metadata||!x.blob)))throw Error('Dokumentmetadaten fehlen');
   await staging.stage(id,{photos:snapshots.photos,documents:stagedDocuments});
   // Read back and validate staged bytes before journal and production writes.
   const checked=await staging.load(id);
   if(documentBridge)await documentBridge.fromStage(checked.documents);
   const r={version:2,status:'pending',id,snapshots:{household:snapshots.household,photos:'staged',documents:'staged'}};
   try{await journal.save(r)}catch(error){ // Keep staged bytes for diagnosis; no production writes.
    throw error;
   }
   try{
    for(const key of KEYS)await adapters[key].replace(target[key]);
    await journal.transition(id,'cleanup');
    await staging.discard(id);
    await journal.clear();
    return {restored:true};
   }catch(error){
    // If journal.clear() succeeded but staging.clear() failed, rollback is unsafe.
    const pending=await journal.read();
    if(pending==null||pending.status==='cleanup')throw error;
    try{await rollback(r)}catch(recoveryError){recoveryError.cause=error;throw recoveryError}
    const failure=Error('Restore-V2 fehlgeschlagen; vorheriger Stand zurückgesetzt');failure.cause=error;throw failure;
   }
  })}
  return Object.freeze({restore,recover});
 }
 return Object.freeze({create});
});
