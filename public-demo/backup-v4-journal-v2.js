'use strict';
// Isolated V2 journal; separate database from the legacy V1 journal.
// Durable here means IndexedDB transaction.oncomplete, not disk fsync.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4JournalV2=api;})(typeof window!=='undefined'?window:null,function(){
 const DB='haushaltsapp-demo-restore-journal-v2',STORE='journal',KEY='active',ID=/^[A-Za-z0-9_-]{1,128}$/,MAX=2*1024*1024;
 function plainFields(o,expected){
  if(!o||Object.getPrototypeOf(o)!==Object.prototype||Reflect.ownKeys(o).length!==expected.length||!Reflect.ownKeys(o).every(k=>typeof k==='string'&&expected.includes(k)))throw Error('Ungültiges V2-Journal');
  for(const key of expected){const d=Object.getOwnPropertyDescriptor(o,key);if(!d||!Object.prototype.hasOwnProperty.call(d,'value')||!d.enumerable)throw Error('Ungültiges V2-Journal')}
 }
 function valid(r){
  plainFields(r,['id','snapshots','status','version']);
  if(r.version!==2||!['pending','cleanup'].includes(r.status)||typeof r.id!=='string'||!ID.test(r.id))throw Error('Ungültiges V2-Journal');
  const s=r.snapshots;
  plainFields(s,['documents','household','photos']);
  if(s.photos!=='staged'||s.documents!=='staged')throw Error('Ungültiges V2-Journal');
  const visiting=new WeakSet();
  function walk(v){
   if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return;
   if(!v||typeof v!=='object'||typeof Blob!=='undefined'&&v instanceof Blob||ArrayBuffer.isView(v)||v instanceof ArrayBuffer||typeof SharedArrayBuffer!=='undefined'&&v instanceof SharedArrayBuffer||Object.getPrototypeOf(v)!==Object.prototype&&!Array.isArray(v))throw Error('V2-Journal enthält nicht unterstützte Daten');
   if(visiting.has(v))throw Error('V2-Journal enthält Zyklen');
   visiting.add(v);
   if(Reflect.ownKeys(v).length!==(Array.isArray(v)?Object.keys(v).length+1:Object.keys(v).length))throw Error('V2-Journal enthält versteckte Felder');
   if(Array.isArray(v)){
    for(let i=0;i<v.length;i++){
     const descriptor=Object.getOwnPropertyDescriptor(v,String(i));
     if(!descriptor)throw Error('V2-Journal enthält Array-Lücken');
     if(!Object.prototype.hasOwnProperty.call(descriptor,'value'))throw Error('V2-Journal enthält Zugriffsfunktionen');
     walk(descriptor.value);
    }
    if(Object.keys(v).length!==v.length)throw Error('V2-Journal enthält zusätzliche Array-Felder');
   }else{
    for(const k of Object.keys(v)){
     const descriptor=Object.getOwnPropertyDescriptor(v,k);
     if(!descriptor||!Object.prototype.hasOwnProperty.call(descriptor,'value'))throw Error('V2-Journal enthält Zugriffsfunktionen');
     walk(descriptor.value);
    }
   }
   visiting.delete(v);
  }
  walk(s.household);
  let json;try{json=JSON.stringify(r)}catch(_){throw Error('V2-Journal nicht serialisierbar')}
  if(json.length*2>MAX)throw Error('V2-Journal zu groß');
 }
 function create({indexedDB,dbName=DB}={}){
  if(!indexedDB||typeof indexedDB.open!=='function')throw Error('IndexedDB nicht verfügbar');
  function open(){return new Promise((resolve,reject)=>{
   let req,settled=false;
   const fail=e=>{if(settled)return;settled=true;reject(e)};
   try{req=indexedDB.open(dbName,1)}catch(e){fail(e);return}
   req.onupgradeneeded=()=>{try{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)}catch(e){fail(e)}};
   req.onblocked=()=>fail(Error('V2-Journal blockiert'));
   req.onerror=()=>fail(req.error||Error('V2-Journal nicht verfügbar'));
   req.onsuccess=()=>{if(settled){req.result.close();return}settled=true;resolve(req.result)};
  })}
  async function tx(mode,run){
   const db=await open();
   return new Promise((resolve,reject)=>{
    let t,req,value,settled=false;
    const finish=e=>{if(settled)return;settled=true;db.close();if(e)reject(e);else resolve(value)};
    try{
     t=db.transaction(STORE,mode);req=run(t.objectStore(STORE),t);
     const priorSuccess=req.onsuccess;
     req.onsuccess=function(event){if(priorSuccess)priorSuccess.call(req,event);value=req.result};
     req.onerror=()=>{};
     t.oncomplete=()=>finish();
     t.onerror=()=>finish(t.error||req.error||Error('V2-Journal-Transaktion fehlgeschlagen'));
     t.onabort=()=>finish(t.error||req.error||Error('V2-Journal-Transaktion abgebrochen'));
    }catch(e){if(t)try{t.abort()}catch(_){}finish(e)}
   });
  }
  async function read(){const r=await tx('readonly',s=>s.get(KEY));if(r===undefined)return null;valid(r);return r}
  async function save(r){valid(r);await tx('readwrite',s=>s.add(r,KEY))}
  async function transition(id,status){
   if(typeof id!=='string'||!ID.test(id)||status!=='cleanup')throw Error('Ungültiger Journal-Übergang');
   // The read+write must happen inside the SAME readwrite transaction.
   await tx('readwrite',(s,t)=>{
    const req=s.get(KEY);
    req.onsuccess=()=>{const old=req.result;if(!old||old.id!==id||old.status!=='pending'){t.abort();return}old.status='cleanup';s.put(old,KEY)};
    return req;
   });
  }
  async function clear(){await tx('readwrite',s=>s.delete(KEY))}
  return Object.freeze({read,save,transition,clear});
 }
 return Object.freeze({create,DB,STORE,KEY,valid});
});
