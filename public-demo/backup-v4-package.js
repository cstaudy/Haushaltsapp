'use strict';
// Test-only v4 envelope. Does not touch browser storage, UI or live data.
// Caller supplies validated household data and archived receipt records.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Package=api;})(typeof window!=='undefined'?window:null,function(){
 const FORMAT='haushaltsapp-demo-backup',VERSION=4,MAX_PHOTOS=100,MAX_PHOTO_BYTES=5*1024*1024,MAX_TOTAL_PHOTO_BYTES=12*1024*1024;
 const hasOwn=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const validId=x=>Number.isSafeInteger(x)&&x>0;
 const validImageType=t=>/^image\/(jpeg|png|webp|gif|bmp)$/.test(t);
 const b64=bytes=>{if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64');let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out)};
 const unb64=s=>{if(typeof s!=='string'||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))throw Error('Ungültiges Bild');const bytes=typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(s,'base64')):Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(b64(bytes)!==s)throw Error('Ungültiges Bild');return bytes};
 const checkBase=(data,archive)=>{
  if(!isObj(data)||!Array.isArray(data.accounts)||!Array.isArray(data.entries)||!Array.isArray(data.fixed)||!Array.isArray(data.categories))throw Error('Ungültige Haushaltsdaten');
  if(!Array.isArray(archive)||archive.length>MAX_PHOTOS)throw Error('Ungültiges Belegarchiv');
  const entries=new Set();
  for(const e of data.entries){if(!isObj(e)||!validId(e.id)||entries.has(e.id))throw Error('Ungültige Buchungs-ID');entries.add(e.id)}
  const archived=new Set();
  for(const a of archive){if(!isObj(a)||!validId(a.id)||entries.has(a.id)||archived.has(a.id))throw Error('Ungültige Archiv-ID');archived.add(a.id)}
  const required=new Set([...data.entries.filter(e=>e.photoStored===true).map(e=>e.id),...archive.map(a=>a.id)]);
  return required;
 };
 const checkPhotos=(photos,required)=>{
  if(!Array.isArray(photos)||photos.length>MAX_PHOTOS)throw Error('Ungültige Fotoliste');
  const ids=new Set();let total=0;
  for(const p of photos){
   if(!isObj(p)||!validId(p.entryId)||ids.has(p.entryId)||!required.has(p.entryId)||!validImageType(p.type))throw Error('Ungültige Fotozuordnung');
   ids.add(p.entryId);
   const bytes=unb64(p.base64);if(bytes.length===0||bytes.length>MAX_PHOTO_BYTES||p.size!==bytes.length)throw Error('Ungültige Fotogröße');
   total+=bytes.length;if(total>MAX_TOTAL_PHOTO_BYTES)throw Error('Fotos insgesamt zu groß');
  }
  if(ids.size!==required.size)throw Error('Mindestens ein Belegfoto fehlt');
 };
 async function create({data,archive,photos,documents,documentCodec}){
  const required=checkBase(data,archive);
  if(!Array.isArray(photos)||photos.length>MAX_PHOTOS)throw Error('Ungültige Fotoliste');
  const encoded=[];for(const p of photos){if(!p||!validId(p.entryId)||!p.file||typeof p.file.arrayBuffer!=='function')throw Error('Belegfoto fehlt');const bytes=new Uint8Array(await p.file.arrayBuffer());encoded.push({entryId:p.entryId,type:p.file.type,size:bytes.length,base64:b64(bytes)})}
  checkPhotos(encoded,required);
  if(!documentCodec||typeof documentCodec.encode!=='function'||typeof documentCodec.decode!=='function')throw Error('Dokumentcodec fehlt');
  const encodedDocs=await documentCodec.encode(documents);
  return {format:FORMAT,version:VERSION,exportedAt:new Date().toISOString(),data,archive,photos:encoded,documents:encodedDocs};
 }
 function inspect(payload,{documentCodec,validateData}={}){
  if(!isObj(payload)||payload.format!==FORMAT||payload.version!==VERSION||!isObj(payload.data)||!Array.isArray(payload.archive)||!Array.isArray(payload.photos)||!Array.isArray(payload.documents))throw Error('Ungültiges Backupformat');
  if(typeof payload.exportedAt!=='string'||!Number.isFinite(Date.parse(payload.exportedAt)))throw Error('Ungültiges Exportdatum');
  if(typeof validateData!=='function'||validateData(payload.data)!==true)throw Error('Haushaltsdaten nicht validiert');
  const required=checkBase(payload.data,payload.archive);checkPhotos(payload.photos,required);
  if(!documentCodec||typeof documentCodec.decode!=='function')throw Error('Dokumentcodec fehlt');
  const docs=documentCodec.decode(payload.documents);
  const images=payload.photos.map(p=>({id:p.entryId,blob:new Blob([unb64(p.base64)],{type:p.type})}));
  return {data:payload.data,archive:payload.archive,photos:images,documents:docs};
 }
 return Object.freeze({FORMAT,VERSION,create,inspect});
});
