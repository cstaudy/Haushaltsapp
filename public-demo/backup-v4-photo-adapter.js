'use strict';
// Isolated adapter for the existing receipt-photo IndexedDB store.
// No UI wiring, no migration, no production writes until explicitly instantiated.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4PhotoAdapter=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-receipts-v1',STORE='images',TYPES=new Set(['image/jpeg','image/png','image/webp','image/gif','image/bmp']);
 function validate(items){
  if(!Array.isArray(items)||items.length>100)throw Error('Ungültige Fotoanzahl');
  const ids=new Set();let total=0;
  for(const item of items){
   if(!item||!Number.isSafeInteger(item.id)||item.id<=0||ids.has(item.id)||!item.blob||typeof item.blob.arrayBuffer!=='function'||!Number.isSafeInteger(item.blob.size)||item.blob.size<1||item.blob.size>5*1024*1024||!TYPES.has(item.blob.type))throw Error('Ungültiges Foto');
   ids.add(item.id);total+=item.blob.size;
   if(total>12*1024*1024)throw Error('Fotos insgesamt zu groß');
  }
 }
 async function* streamBlob(blob,{chunkSize=64*1024,signal}={}){
  if(!blob||typeof blob.slice!=='function'||!Number.isSafeInteger(blob.size)||blob.size<1||!Number.isSafeInteger(chunkSize)||chunkSize<1||chunkSize>8*1024*1024)throw Error('Ungültiger Streaming-Blob');
  for(let offset=0;offset<blob.size;offset+=chunkSize){if(signal?.aborted)throw Error('Binärlesung abgebrochen');const expected=Math.min(chunkSize,blob.size-offset);const part=blob.slice(offset,offset+expected);if(!part||typeof part.arrayBuffer!=='function')throw Error('Binärlesung nicht verfügbar');let bytes;try{bytes=new Uint8Array(await part.arrayBuffer())}catch(e){const error=Error('Binärlesung fehlgeschlagen');error.cause=e;throw error}if(bytes.byteLength!==expected)throw Error('Binärdaten während Lesung verändert');yield bytes}
 }
 function create({indexedDB,dbName=DB}={}){
  if(!indexedDB||typeof indexedDB.open!=='function')throw Error('IndexedDB nicht verfügbar');
  function open(){return new Promise((resolve,reject)=>{
   let req,done=false;const fail=e=>{if(!done){done=true;reject(e)}};
   try{req=indexedDB.open(dbName,1)}catch(e){fail(e);return}
   req.onupgradeneeded=()=>{try{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)}catch(e){fail(e)}};
   req.onerror=()=>fail(req.error||Error('Foto-Datenbankfehler'));
   req.onblocked=()=>fail(Error('Foto-Datenbank blockiert'));
   req.onsuccess=()=>{if(done){req.result.close();return}done=true;resolve(req.result)};
  })}
  async function snapshot(){
   const db=await open();
   return new Promise((resolve,reject)=>{
    let tx,keys,values,done=false;
    const finish=(e,v)=>{if(done)return;done=true;db.close();e?reject(e):resolve(v)};
    try{
     tx=db.transaction(STORE,'readonly');const s=tx.objectStore(STORE),k=s.getAllKeys(),v=s.getAll();
     k.onsuccess=()=>{keys=k.result};v.onsuccess=()=>{values=v.result};
     tx.oncomplete=()=>{
      try{if(!Array.isArray(keys)||!Array.isArray(values)||keys.length!==values.length)throw Error('Foto-Snapshot unvollständig');
       const out=keys.map((id,i)=>({id,blob:values[i]}));validate(out);finish(null,out)}
      catch(e){finish(e)}
     };
     tx.onerror=()=>finish(tx.error||Error('Foto-Snapshot fehlgeschlagen'));
     tx.onabort=()=>finish(tx.error||Error('Foto-Snapshot abgebrochen'));
    }catch(e){if(tx)try{tx.abort()}catch(_){}finish(e)}
   });
  }
  async function replace(items){
   validate(items);const db=await open();
   return new Promise((resolve,reject)=>{
    let tx,done=false;
    const finish=e=>{if(done)return;done=true;db.close();e?reject(e):resolve()};
    try{
     tx=db.transaction(STORE,'readwrite');const s=tx.objectStore(STORE);
     s.clear();for(const item of items)s.put(item.blob,item.id);
     tx.oncomplete=()=>finish();
     tx.onerror=()=>finish(tx.error||Error('Foto-Transaktion fehlgeschlagen'));
     tx.onabort=()=>finish(tx.error||Error('Foto-Transaktion abgebrochen'));
    }catch(e){if(tx)try{tx.abort()}catch(_){}finish(e)}
   });
  }
  async function* stream(id,options={}){if(!Number.isSafeInteger(id)||id<=0)throw Error('Ungültige Foto-ID');const db=await open();const blob=await new Promise((resolve,reject)=>{let tx,req,done=false;const finish=(e,v)=>{if(done)return;done=true;db.close();e?reject(e):resolve(v)};try{tx=db.transaction(STORE,'readonly');req=tx.objectStore(STORE).get(id);req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error||Error('Foto nicht lesbar'));tx.onabort=()=>finish(tx.error||Error('Fotolesung abgebrochen'))}catch(e){finish(e)}});for await(const bytes of streamBlob(blob,options))yield bytes}
  return Object.freeze({snapshot,replace,stream});
 }
 return Object.freeze({create,DB,STORE,validate,streamBlob});
});

