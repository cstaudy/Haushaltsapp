'use strict';
// Isolated lossless document record conversion for V2 staging.
// Validates metadata through the existing V4 document codec.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4DocumentBridge=api;})(typeof window!=='undefined'?window:null,function(){
 const fields=['id','name','size','month','createdAt'];
 function create({documentsCodec}={}){
  if(!documentsCodec||typeof documentsCodec.encode!=='function'||typeof documentsCodec.decode!=='function')throw Error('Dokument-Codec fehlt');
  async function toStage(records){
   // Existing codec validates IDs, MIME, size, dates, duplicate IDs and totals.
   const encoded=await documentsCodec.encode(records);
   return encoded.map((r,i)=>({
    id:r.id,blob:records[i].file,
    metadata:{id:r.id,name:r.name,size:r.size,month:r.month,createdAt:r.createdAt}
   }));
  }
  async function fromStage(records){
   if(!Array.isArray(records))throw Error('Ungültige Staging-Dokumente');
   const native=records.map(r=>{
    if(!r||!r.metadata||Object.getPrototypeOf(r.metadata)!==Object.prototype||Object.keys(r.metadata).sort().join(',')!==fields.slice().sort().join(',')||r.id!==r.metadata.id||!r.blob||typeof r.blob.arrayBuffer!=='function')throw Error('Dokumentmetadaten fehlen');
    return {...r.metadata,file:r.blob};
   });
   // Encode+decode is a strict canonical validation of restored metadata and bytes.
   return documentsCodec.decode(await documentsCodec.encode(native));
  }
  return Object.freeze({toStage,fromStage});
 }
 return Object.freeze({create});
});
