'use strict';
// Isolated v2 binary manifest codec. No IndexedDB, UI or production integration.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4BinaryManifest=api;})(typeof window!=='undefined'?window:null,function(){
 const VERSION=2,MAX_FILES=200,MAX_TOTAL=24*1024*1024;
 const rules={photos:{count:100,each:5*1024*1024,total:12*1024*1024,types:new Set(['image/jpeg','image/png','image/webp','image/gif','image/bmp'])},documents:{count:100,each:1024*1024,total:12*1024*1024,types:new Set(['text/csv','text/plain','application/vnd.ms-excel',''])}};
 const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 const encoder=new TextEncoder();
 function canonicalMetadata(item){
  if(!Object.prototype.hasOwnProperty.call(item,'metadata'))return null; // legacy isolated tests
  const m=item.metadata;
  if(!m||Object.getPrototypeOf(m)!==Object.prototype||Object.keys(m).sort().join(',')!=='createdAt,id,month,name,size'||m.id!==item.id||typeof m.name!=='string'||m.name.length>120||!/^[^\\\/\u0000-\u001f]+[.](csv|txt)$/i.test(m.name)||typeof m.month!=='string'||m.month!==''&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month)||typeof m.createdAt!=='string'||!/^\d{4}-\d\d-\d\dT/.test(m.createdAt)||!Number.isFinite(Date.parse(m.createdAt))||m.size!==item.blob.size)throw Error('Ungültige Dokumentmetadaten');
  return JSON.stringify([m.id,m.name,m.size,m.month,m.createdAt]);
 }
 const idOk=(id,kind)=>kind==='photos'?Number.isSafeInteger(id)&&id>0:typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);
 function create({crypto,requireDocumentMetadata=false}={}){
  if(!crypto||!crypto.subtle||typeof crypto.subtle.digest!=='function')throw Error('SHA-256 nicht verfügbar');
  if(typeof requireDocumentMetadata!=='boolean')throw Error('Ungültige Manifest-Konfiguration');
  async function build(groups){
   if(!groups||typeof groups!=='object'||Array.isArray(groups))throw Error('Ungültige Dateigruppen');
   const manifest={version:VERSION,algorithm:'SHA-256',files:[]},seen=new Set();let grand=0;
   for(const kind of ['photos','documents']){
    const items=groups[kind],rule=rules[kind];
    if(!Array.isArray(items)||items.length>rule.count)throw Error('Ungültige Dateianzahl');
    let sum=0;
    for(const item of items){
     if(!item||!idOk(item.id,kind)||!item.blob||typeof item.blob.arrayBuffer!=='function'||!Number.isSafeInteger(item.blob.size)||item.blob.size<1||item.blob.size>rule.each)throw Error('Ungültige Datei');
     const key=kind+':'+item.id;
     if(seen.has(key))throw Error('Doppelte Datei-ID');seen.add(key);
     const type=item.blob.type;
     if(!rule.types.has(type))throw Error('Nicht unterstützter Dateityp');
     sum+=item.blob.size;grand+=item.blob.size;
     if(sum>rule.total||grand>MAX_TOTAL||manifest.files.length>=MAX_FILES)throw Error('Dateien insgesamt zu groß');
     const buffer=await item.blob.arrayBuffer();
     if(buffer.byteLength!==item.blob.size)throw Error('Datei während Prüfung verändert');
     const sha256=hex(await crypto.subtle.digest('SHA-256',buffer));
     const meta=kind==='documents'?canonicalMetadata(item):null;
     if(kind==='documents'&&requireDocumentMetadata&&meta===null)throw Error('Dokumentmetadaten fehlen');
     const metadataSha256=meta===null?null:hex(await crypto.subtle.digest('SHA-256',encoder.encode(meta)));
     manifest.files.push({kind,id:item.id,type,size:buffer.byteLength,sha256,...(kind==='documents'?{metadataSha256}:{})});
    }
   }
   return manifest;
  }
  async function verify(manifest,groups){
   if(!manifest||Object.getPrototypeOf(manifest)!==Object.prototype||Object.keys(manifest).sort().join(',')!=='algorithm,files,version'||manifest.version!==VERSION||manifest.algorithm!=='SHA-256'||!Array.isArray(manifest.files))throw Error('Ungültiges Manifest');
   for(const file of manifest.files){
    if(!file||Object.getPrototypeOf(file)!==Object.prototype||Object.keys(file).sort().join(',')!==(file.kind==='documents'?'id,kind,metadataSha256,sha256,size,type':'id,kind,sha256,size,type')||typeof file.sha256!=='string'||!/^[a-f0-9]{64}$/.test(file.sha256)||(file.kind==='documents'&&file.metadataSha256!==null&&!(typeof file.metadataSha256==='string'&&/^[a-f0-9]{64}$/.test(file.metadataSha256))))throw Error('Ungültiges Manifest');
   }
   const rebuilt=await build(groups);
   if(rebuilt.files.length!==manifest.files.length)throw Error('Manifest stimmt nicht überein');
   for(let i=0;i<rebuilt.files.length;i++){
    const a=rebuilt.files[i],b=manifest.files[i];
    if(!b||Object.keys(a).some(k=>a[k]!==b[k]))throw Error('Manifest stimmt nicht überein');
   }
   return true;
  }
  return Object.freeze({build,verify});
 }
 return Object.freeze({create,VERSION,MAX_FILES,MAX_TOTAL});
});
