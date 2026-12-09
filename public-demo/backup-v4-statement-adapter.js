'use strict';
// Isolated adapter for the existing statement-documents IndexedDB store.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4StatementAdapter=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-statement-docs-v1',STORE='documents';
 async function* streamBlob(blob,{chunkSize=64*1024,signal}={}){
  if(!blob||typeof blob.slice!=='function'||!Number.isSafeInteger(blob.size)||blob.size<1||!Number.isSafeInteger(chunkSize)||chunkSize<1||chunkSize>8*1024*1024)throw Error('Ungültiger Dokument-Stream');
  for(let offset=0;offset<blob.size;offset+=chunkSize){if(signal?.aborted)throw Error('Dokumentlesung abgebrochen');const expected=Math.min(chunkSize,blob.size-offset);const part=blob.slice(offset,offset+expected);if(!part||typeof part.arrayBuffer!=='function')throw Error('Dokumentlesung nicht verfügbar');let bytes;try{bytes=new Uint8Array(await part.arrayBuffer())}catch(e){const error=Error('Dokumentlesung fehlgeschlagen');error.cause=e;throw error}if(bytes.byteLength!==expected)throw Error('Dokumentdaten während Lesung verändert');yield bytes}
 }
 function create({indexedDB,documentsCodec,dbName=DB}={}){
  if(!indexedDB||typeof indexedDB.open!=='function'||!documentsCodec||typeof documentsCodec.encode!=='function')throw Error('Dokumentadapter-Konfiguration fehlt');
  async function validate(records){await documentsCodec.encode(records)}
  function open(){return new Promise((resolve,reject)=>{
   let req,done=false;const fail=e=>{if(!done){done=true;reject(e)}};
   try{req=indexedDB.open(dbName,1)}catch(e){fail(e);return}
   req.onupgradeneeded=()=>{try{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'})}catch(e){fail(e)}};
   req.onerror=()=>fail(req.error||Error('Dokumentdatenbank nicht verfügbar'));
   req.onblocked=()=>fail(Error('Dokumentdatenbank blockiert'));
   req.onsuccess=()=>{if(done){req.result.close();return}done=true;resolve(req.result)};
  })}
  async function transact(mode,run){
   const db=await open();
   return new Promise((resolve,reject)=>{
    let tx,req,value,done=false;
    const finish=e=>{if(done)return;done=true;db.close();e?reject(e):resolve(value)};
    try{
     tx=db.transaction(STORE,mode);req=run(tx.objectStore(STORE));
     if(req)req.onsuccess=()=>{value=req.result};
     tx.oncomplete=()=>finish();
     tx.onerror=()=>finish(tx.error||Error('Dokumenttransaktion fehlgeschlagen'));
     tx.onabort=()=>finish(tx.error||Error('Dokumenttransaktion abgebrochen'));
    }catch(e){if(tx)try{tx.abort()}catch(_){}finish(e)}
   });
  }
  async function snapshot(){const records=await transact('readonly',s=>s.getAll());await validate(records);return records}
  async function replace(records){
   await validate(records); // All validation before any production writes.
   await transact('readwrite',s=>{s.clear();for(const r of records)s.put(r);return null});
  }
  async function* stream(id,options={}){if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error('Ungültige Dokument-ID');const db=await open();const record=await new Promise((resolve,reject)=>{let tx,req,done=false;const finish=(e,v)=>{if(done)return;done=true;db.close();e?reject(e):resolve(v)};try{tx=db.transaction(STORE,'readonly');req=tx.objectStore(STORE).get(id);req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error||Error('Dokument nicht lesbar'));tx.onabort=()=>finish(tx.error||Error('Dokumentlesung abgebrochen'))}catch(e){finish(e)}});if(!record||!record.file)throw Error('Dokumentdatei fehlt');for await(const bytes of streamBlob(record.file,options))yield bytes}
  return Object.freeze({snapshot,replace,stream});
 }
 return Object.freeze({create,DB,STORE,streamBlob});
});

