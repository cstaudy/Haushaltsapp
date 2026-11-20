'use strict';
// Isolated IndexedDB backing store for binary staging. Never opened by index.html.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4BinaryStagingStore=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-binary-staging-v2',STORE='staged';
 function create({indexedDB,dbName=DB}={}){
  if(!indexedDB||typeof indexedDB.open!=='function')throw Error('IndexedDB nicht verfügbar');
  function open(){return new Promise((resolve,reject)=>{
   let request,done=false;
   const fail=e=>{if(done)return;done=true;reject(e)};
   try{request=indexedDB.open(dbName,1)}catch(e){fail(e);return}
   request.onupgradeneeded=()=>{try{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)}catch(e){fail(e)}};
   request.onerror=()=>fail(request.error||Error('Staging-Datenbankfehler'));
   request.onblocked=()=>fail(Error('Staging-Datenbank blockiert'));
   request.onsuccess=()=>{if(done){request.result.close();return}done=true;resolve(request.result)};
  })}
  async function tx(mode,operation){
   const db=await open();
   return new Promise((resolve,reject)=>{
    let transaction,request,value,done=false;
    const finish=(err)=>{if(done)return;done=true;db.close();if(err)reject(err);else resolve(value)};
    try{
     transaction=db.transaction(STORE,mode);
     request=operation(transaction.objectStore(STORE));
     request.onsuccess=()=>{value=request.result};
     request.onerror=()=>{};
     transaction.oncomplete=()=>finish();
     transaction.onerror=()=>finish(transaction.error||request.error||Error('Staging-Transaktion fehlgeschlagen'));
     transaction.onabort=()=>finish(transaction.error||request.error||Error('Staging-Transaktion abgebrochen'));
    }catch(e){if(transaction)try{transaction.abort()}catch(_){}finish(e)}
   });
  }
  return Object.freeze({
   read:id=>tx('readonly',s=>s.get(id)),
   commit:(id,record)=>tx('readwrite',s=>s.add(record,id)), // add rejects duplicate IDs
   remove:id=>tx('readwrite',s=>s.delete(id))
  });
 }
 return Object.freeze({create,DB,STORE});
});
