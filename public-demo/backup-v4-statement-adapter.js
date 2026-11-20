'use strict';
// Isolated adapter for the existing statement-documents IndexedDB store.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4StatementAdapter=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-statement-docs-v1',STORE='documents';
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
  return Object.freeze({snapshot,replace});
 }
 return Object.freeze({create,DB,STORE});
});
