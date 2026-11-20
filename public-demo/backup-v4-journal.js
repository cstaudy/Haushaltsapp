'use strict';
// Isolated IndexedDB journal adapter. Not loaded by index.html.
// A resolved write means IndexedDB transaction.oncomplete fired, NOT disk fsync.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Journal=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-restore-journal-v1',STORE='journal',KEY='pending',MAX_ESTIMATED_BYTES=32*1024*1024;
 function create({indexedDB,dbName=DB}={}){
  if(!indexedDB||typeof indexedDB.open!=='function')throw Error('IndexedDB nicht verfügbar');
  function open(){return new Promise((resolve,reject)=>{
   let req,settled=false;
   const fail=error=>{if(settled)return;settled=true;reject(error)};
   try{req=indexedDB.open(dbName,1)}catch(e){fail(e);return}
   req.onupgradeneeded=()=>{try{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)}catch(e){fail(e)}};
   req.onsuccess=()=>{if(settled){req.result.close();return}settled=true;resolve(req.result)};
   req.onerror=()=>fail(req.error||Error('Journal-Datenbank nicht verfügbar'));
   req.onblocked=()=>fail(Error('Journal-Datenbank durch anderen Tab blockiert'));
  })}
  async function transaction(mode,run){
   const db=await open();
   return new Promise((resolve,reject)=>{
    let tx,request,value,settled=false;
    const finish=(error,result)=>{if(settled)return;settled=true;db.close();if(error)reject(error);else resolve(result)};
    try{
     tx=db.transaction(STORE,mode);
     request=run(tx.objectStore(STORE));
     request.onsuccess=()=>{value=request.result};
     request.onerror=()=>{}; // transaction.onerror handles rejection
     tx.oncomplete=()=>finish(null,value);
     tx.onerror=()=>finish(tx.error||request.error||Error('Journal-Transaktion fehlgeschlagen'));
     tx.onabort=()=>finish(tx.error||Error('Journal-Transaktion abgebrochen'));
    }catch(e){if(tx)try{tx.abort()}catch(_){}finish(e)}
   });
  }
  function estimate(record){
   // Fail closed for binary and non-JSON values: JSON.stringify undercounts
   // Blob, ArrayBuffer and TypedArray payloads stored by IndexedDB.
   const visiting=new WeakSet();
   function validate(value){
    if(value===null||typeof value==='string'||typeof value==='boolean')return;
    if(typeof value==='number'&&Number.isFinite(value))return;
    if(typeof value!=='object')throw Error('Journal enthält nicht unterstützte Daten');
    if(ArrayBuffer.isView(value)||value instanceof ArrayBuffer||
       (typeof Blob!=='undefined'&&value instanceof Blob)||
       (typeof SharedArrayBuffer!=='undefined'&&value instanceof SharedArrayBuffer))
      throw Error('Binärdaten im Journal noch nicht unterstützt');
    if(!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)
      throw Error('Journal enthält nicht unterstützte Daten');
    if(visiting.has(value))throw Error('Journal nicht serialisierbar');
    visiting.add(value);
    for(const key of Object.keys(value))validate(value[key]);
    visiting.delete(value);
   }
   validate(record);
   let json;try{json=JSON.stringify(record)}catch(_){throw Error('Journal nicht serialisierbar')}
   if(typeof json!=='string')throw Error('Journal nicht serialisierbar');
   if(json.length*2>MAX_ESTIMATED_BYTES)throw Error('Journal zu groß');
  }
  return Object.freeze({
   read:async()=>{const v=await transaction('readonly',s=>s.get(KEY));return v===undefined?null:v},
   save:async record=>{if(!record||record.version!==1||record.status!=='pending'||!record.snapshots||typeof record.snapshots!=='object'||!Array.isArray(record.snapshots.photos)||!Array.isArray(record.snapshots.documents)||!record.snapshots.household||typeof record.snapshots.household!=='object'||Array.isArray(record.snapshots.household)||!Object.prototype.hasOwnProperty.call(record.snapshots.household,'data')||record.snapshots.household.data===undefined||!Array.isArray(record.snapshots.household.archive))throw Error('Ungültiges Journal');estimate(record);await transaction('readwrite',s=>s.add(record,KEY))},
   clear:async()=>{await transaction('readwrite',s=>s.delete(KEY))}
  });
 }
 return Object.freeze({create,DB,STORE,KEY});
});
