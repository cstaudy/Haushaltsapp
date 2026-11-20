'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-recovery-composition.js');
function fixture(){
 const seen={},modules={documentsCodec:{encode:async()=>[]}};
 for(const name of ['manifest','stagingStore','staging','journal','photoAdapter','statementAdapter','householdAdapter','documentBridge','lock','recovery']){
  modules[name]={create:args=>{
   seen[name]=args;
   if(name==='lock')return {run:fn=>fn()};
   if(name==='recovery')return {recover:async()=>({recovered:false}),restore:async()=>({restored:true})};
   return {tag:name};
  }};
 }
 return {seen,modules,args:{indexedDB:{},storage:{},crypto:{},locks:{},modules}};
}
test('composition requires all dependencies',()=>assert.throws(()=>create({}),/Abhängigkeiten/));
test('all storage and recovery dependencies are injected',()=>{
 const f=fixture();create(f.args);
 assert.equal(f.seen.manifest.crypto,f.args.crypto);
 assert.equal(f.seen.stagingStore.indexedDB,f.args.indexedDB);
 assert.equal(f.seen.journal.indexedDB,f.args.indexedDB);
 assert.equal(f.seen.photoAdapter.indexedDB,f.args.indexedDB);
 assert.equal(f.seen.statementAdapter.documentsCodec,f.modules.documentsCodec);
 assert.equal(f.seen.householdAdapter.storage,f.args.storage);
 assert.equal(f.seen.recovery.documentBridge.tag,'documentBridge');
 assert.equal(f.seen.recovery.adapters.documents.tag,'statementAdapter');
});
test('restore blocked until startup recovery succeeds',async()=>{
 const f=fixture(),api=create(f.args);
 assert.throws(()=>api.restore({}),/Startprüfung fehlt/);
 assert.deepEqual(await api.recover(),{recovered:false});
 assert.deepEqual(await api.restore({}),{restored:true});
});
test('failed recovery does not unlock restore',async()=>{
 const f=fixture();f.modules.recovery.create=()=>({recover:async()=>{throw Error('damaged journal')},restore:async()=>({restored:true})});
 const api=create(f.args);
 await assert.rejects(api.recover(),/damaged journal/);
 assert.throws(()=>api.restore({}),/Startprüfung fehlt/);
});
