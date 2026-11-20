'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-journal-v2.js');
function fakeIndexedDB(){
 const data=new Map();
 const db={objectStoreNames:{contains:()=>true},createObjectStore(){},close(){},
  transaction(_name,mode){
   const tx={error:null,oncomplete:null,onerror:null,onabort:null,aborted:false,abort(){this.aborted=true;queueMicrotask(()=>this.onabort?.())}};
   let pending=0;
   function request(fn){
    const r={result:undefined,error:null,onsuccess:null,onerror:null};pending++;
    queueMicrotask(()=>{
     if(tx.aborted)return;
     try{r.result=fn();r.onsuccess?.({target:r})}
     catch(e){r.error=e;tx.error=e;r.onerror?.({target:r});tx.abort()}
     pending--;
     queueMicrotask(()=>{if(!tx.aborted&&pending===0)tx.oncomplete?.()});
    });
    return r;
   }
   tx.objectStore=()=>({
    get:k=>request(()=>structuredClone(data.get(k))),
    add:(v,k)=>request(()=>{if(data.has(k))throw Error('ConstraintError');data.set(k,structuredClone(v));return k}),
    put:(v,k)=>request(()=>{data.set(k,structuredClone(v));return k}),
    delete:k=>request(()=>{data.delete(k)})
   });
   return tx;
  }
 };
 return {data,open(){const r={result:db,onupgradeneeded:null,onblocked:null,onerror:null,onsuccess:null};queueMicrotask(()=>r.onsuccess?.());return r}};
}
const record=()=>({version:2,status:'pending',id:'run_1',snapshots:{household:{current:null,previous:null,archive:null},photos:'staged',documents:'staged'}});
test('pending -> cleanup actually persists in one readwrite transaction',async()=>{
 const idb=fakeIndexedDB(),j=create({indexedDB:idb});
 await j.save(record());await j.transition('run_1','cleanup');
 assert.equal((await j.read()).status,'cleanup');
});
test('wrong transition ID aborts and preserves pending journal',async()=>{
 const idb=fakeIndexedDB(),j=create({indexedDB:idb});
 await j.save(record());
 await assert.rejects(j.transition('another','cleanup'),/abgebrochen/);
 assert.equal((await j.read()).status,'pending');
});
test('duplicate journal save fails without overwriting original',async()=>{
 const idb=fakeIndexedDB(),j=create({indexedDB:idb});
 await j.save(record());
 await assert.rejects(j.save(record()),/ConstraintError/);
 assert.equal((await j.read()).status,'pending');
});
test('cleanup clears persisted journal',async()=>{
 const idb=fakeIndexedDB(),j=create({indexedDB:idb});
 await j.save(record());await j.transition('run_1','cleanup');await j.clear();
 assert.equal(await j.read(),null);
});
