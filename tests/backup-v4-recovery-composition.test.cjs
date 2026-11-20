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
 assert.equal(f.seen.manifest.requireDocumentMetadata,true);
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

test('concurrent startup recovery is rejected',async()=>{
 const f=fixture();let release;
 f.modules.recovery.create=()=>({recover:()=>new Promise(resolve=>{release=resolve}),restore:async()=>({restored:true})});
 const api=create(f.args),pending=api.recover();
 await assert.rejects(api.recover(),/bereits aktiv/);
 assert.throws(()=>api.restore({}),/Startprüfung fehlt/);
 release({recovered:false});await pending;
});
test('restore is serialized against recovery and second restore',async()=>{
 const f=fixture();let release;
 f.modules.recovery.create=()=>({recover:async()=>({recovered:false}),restore:()=>new Promise(resolve=>{release=resolve})});
 const api=create(f.args);await api.recover();
 const pending=api.restore({});
 assert.throws(()=>api.restore({}),/bereits aktiv/);
 await assert.rejects(api.recover(),/bereits aktiv/);
 release({restored:true});await pending;
 assert.deepEqual(await api.recover(),{recovered:false});
});
test('failed restore requires fresh recovery before retry',async()=>{
 const f=fixture();let calls=0;
 f.modules.recovery.create=()=>({recover:async()=>({recovered:false}),restore:async()=>{if(++calls===1)throw Error('failure');return {restored:true}}});
 const api=create(f.args);await api.recover();
 await assert.rejects(api.restore({}),/failure/);
 assert.throws(()=>api.restore({}),/Startprüfung fehlt/);
 assert.deepEqual(await api.recover(),{recovered:false});
 assert.deepEqual(await api.restore({}),{restored:true});
});
