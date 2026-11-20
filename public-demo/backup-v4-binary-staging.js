'use strict';
// Isolated binary staging coordinator; never touches production stores or UI.
// Store contract: read(id), commit(id, record) (atomic, no overwrite), remove(id).
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4BinaryStaging=api;})(typeof window!=='undefined'?window:null,function(){
 const ID=/^[a-zA-Z0-9_-]{1,128}$/;
 const keys=['photos','documents'];
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function create({manifestCodec,store}={}){
  if(!manifestCodec||typeof manifestCodec.build!=='function'||typeof manifestCodec.verify!=='function'||!store||['read','commit','remove'].some(k=>typeof store[k]!=='function'))throw Error('Staging-Konfiguration unvollständig');
  function checkId(id){if(typeof id!=='string'||!ID.test(id))throw Error('Ungültige Staging-ID')}
  function checkGroups(groups){if(!groups||keys.some(k=>!Array.isArray(groups[k])))throw Error('Ungültige Dateigruppen')}
  async function stage(id,groups){
   checkId(id);checkGroups(groups);
   // Copy all blobs before committing, so caller mutations cannot change staged bytes.
   const copies={photos:[],documents:[]};
   for(const kind of keys)for(const item of groups[kind]){
    if(!item||!item.blob||typeof item.blob.arrayBuffer!=='function')throw Error('Ungültige Datei');
    const bytes=await item.blob.arrayBuffer();
    if(bytes.byteLength!==item.blob.size)throw Error('Datei während Staging verändert');
    copies[kind].push({id:item.id,blob:new Blob([bytes],{type:item.blob.type}),...(kind==='documents'&&item.metadata?{metadata:structuredClone(item.metadata)}:{})});
   }
   const manifest=await manifestCodec.build(copies);
   const record={version:2,id,manifest,groups:copies};
   await store.commit(id,record); // Must be atomic, reject existing ID and await transaction.oncomplete.
   await load(id); // Verify actual stored bytes before reporting a successful stage.
   return manifest;
  }
  async function load(id){
   checkId(id);
   const record=await store.read(id);
   if(!record||record.version!==2||record.id!==id||!own(record,'manifest')||!own(record,'groups'))throw Error('Staging fehlt oder ist ungültig');
   checkGroups(record.groups);
   await manifestCodec.verify(record.manifest,record.groups);
   return record.groups;
  }
  async function clear(id){
   checkId(id);
   // Refuse to delete corrupted staging: keep it for diagnosis/recovery.
   await load(id);
   await store.remove(id);
  }
  async function discard(id){checkId(id);await store.remove(id)} // Idempotent cleanup only after journal status=cleanup.
  return Object.freeze({stage,load,clear,discard});
 }
 return Object.freeze({create});
});
