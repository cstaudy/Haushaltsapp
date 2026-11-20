'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-binary-staging-store.js');
function fakeIDB({blocked=false,writeError=false,abort=false}={}){
 const data=new Map();let opened=0,closed=0,late;
 const indexedDB={open(){opened++;const req={result:null,error:null};queueMicrotask(()=>{
  const db={objectStoreNames:{contains:()=>true},createObjectStore(){},close(){closed++},transaction(){
   const tx={error:null,oncomplete:null,onerror:null,onabort:null,abort(){this.error=Error('aborted');queueMicrotask(()=>this.onabort?.())},objectStore(){return {
    get(k){return operation(()=>data.get(k))},
    add(v,k){return operation(()=>{if(writeError)throw Error('QuotaExceededError');if(data.has(k))throw Error('ConstraintError');data.set(k,structuredClone(v));return k})},
    delete(k){return operation(()=>{data.delete(k)})}
   }}};
   function operation(fn){const r={result:null,error:null,onsuccess:null,onerror:null};queueMicrotask(()=>{if(abort){tx.error=Error('aborted');tx.onabort?.();return}try{r.result=fn();r.onsuccess?.();queueMicrotask(()=>tx.oncomplete?.())}catch(e){r.error=e;tx.error=e;r.onerror?.();queueMicrotask(()=>tx.onerror?.())}});return r}
   return tx
  }};
  req.result=db;late=req;if(blocked)req.onblocked?.();else req.onsuccess?.()
 });return req}};
 return {indexedDB,data,get opened(){return opened},get closed(){return closed},late:()=>late};
}
test('staging store commits, reads and deletes',async()=>{
 const x=fakeIDB(),s=create(x);await s.commit('a',{value:1});
 assert.deepEqual(await s.read('a'),{value:1});await s.remove('a');
 assert.equal(await s.read('a'),undefined);assert.equal(x.opened,x.closed);
});
test('duplicate stage ID fails without replacing data',async()=>{
 const x=fakeIDB(),s=create(x);await s.commit('a',{value:1});
 await assert.rejects(s.commit('a',{value:2}),/ConstraintError/);
 assert.deepEqual(await s.read('a'),{value:1});
});
test('quota failure rejects and closes database',async()=>{
 const x=fakeIDB({writeError:true}),s=create(x);
 await assert.rejects(s.commit('a',{value:1}),/QuotaExceededError/);
 assert.equal(x.data.size,0);assert.equal(x.opened,x.closed);
});
test('aborted transaction rejects',async()=>{
 const x=fakeIDB({abort:true}),s=create(x);
 await assert.rejects(s.read('a'),/aborted/);assert.equal(x.opened,x.closed);
});
test('blocked open rejects and closes late success',async()=>{
 const x=fakeIDB({blocked:true}),s=create(x);
 await assert.rejects(s.read('a'),/blockiert/);
 x.late().onsuccess();assert.equal(x.closed,1);
});
test('missing IndexedDB fails closed',()=>assert.throws(()=>create({}),/IndexedDB/));
test('synchronous IndexedDB open exception rejects',async()=>{
 const s=create({indexedDB:{open(){throw Error('denied')}}});
 await assert.rejects(s.read('a'),/denied/);
});
