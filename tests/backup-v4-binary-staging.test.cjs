'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const {create:manifest}=require('../public-demo/backup-v4-binary-manifest.js');
const {create:staging}=require('../public-demo/backup-v4-binary-staging.js');
const codec=manifest({crypto:webcrypto});
const groups=()=>({photos:[{id:12,blob:new Blob(['photo'],{type:'image/png'})}],documents:[{id:'doc_1',blob:new Blob(['text'],{type:'text/plain'})}]});
function memory(){
 const records=new Map();let fail=false;
 return {records,fail:v=>fail=v,async read(id){return records.get(id)||null},async commit(id,r){if(fail)throw Error('QuotaExceededError');if(records.has(id))throw Error('Staging-ID bereits vorhanden');records.set(id,structuredClone(r))},async remove(id){records.delete(id)}};
}
test('stage and load both binary groups',async()=>{
 const store=memory(),s=staging({manifestCodec:codec,store});
 const m=await s.stage('run_1',groups());
 assert.equal(m.files.length,2);
 const loaded=await s.load('run_1');
 assert.equal(await loaded.photos[0].blob.text(),'photo');
 assert.equal(await loaded.documents[0].blob.text(),'text');
});
test('stage does not overwrite existing ID',async()=>{
 const s=staging({manifestCodec:codec,store:memory()});await s.stage('run_1',groups());
 await assert.rejects(s.stage('run_1',groups()),/bereits vorhanden/);
});
test('changed stored blob rejected on load and clear',async()=>{
 const store=memory(),s=staging({manifestCodec:codec,store});await s.stage('run_1',groups());
 store.records.get('run_1').groups.photos[0].blob=new Blob(['alter'],{type:'image/png'});
 await assert.rejects(s.load('run_1'),/Manifest stimmt/);
 await assert.rejects(s.clear('run_1'),/Manifest stimmt/);
 assert.equal(store.records.size,1);
});
test('missing stage fails closed',async()=>{
 const s=staging({manifestCodec:codec,store:memory()});
 await assert.rejects(s.load('absent'),/Staging fehlt/);
});
test('quota error leaves no record',async()=>{
 const store=memory(),s=staging({manifestCodec:codec,store});store.fail(true);
 await assert.rejects(s.stage('run_1',groups()),/QuotaExceededError/);
 assert.equal(store.records.size,0);
});
test('clear removes verified staging',async()=>{
 const store=memory(),s=staging({manifestCodec:codec,store});
 await s.stage('run_1',groups());await s.clear('run_1');
 assert.equal(store.records.size,0);
});
test('invalid stage ID and missing groups rejected',async()=>{
 const s=staging({manifestCodec:codec,store:memory()});
 await assert.rejects(s.stage('../bad',groups()),/Staging-ID/);
 await assert.rejects(s.stage('good',{photos:[]}),/Dateigruppen/);
});
test('staged blob is copied before commit',async()=>{
 const store=memory(),s=staging({manifestCodec:codec,store});
 const original=groups();await s.stage('run_1',original);
 original.photos[0].blob=new Blob(['changed'],{type:'image/png'});
 assert.equal(await (await s.load('run_1')).photos[0].blob.text(),'photo');
});
