'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-staged-recovery.js');
function fixture(){
 const state={photos:[{id:1,blob:new Blob(['old'],{type:'image/png'})}],documents:[{id:'d',blob:new Blob(['old'],{type:'text/plain'})}],household:{data:'old'}};
 let record=null,staged=null,fail=null,writes=0;
 const clone=x=>structuredClone(x);
 const adapters=Object.fromEntries(Object.keys(state).map(k=>[k,{async snapshot(){return clone(state[k])},async replace(v){writes++;if(fail===k)throw Error('replace failed '+k);state[k]=clone(v)}}]));
 const staging={async stage(id,g){if(fail==='stage')throw Error('stage failed');staged={id,g:clone(g)}},async load(id){if(!staged||staged.id!==id||fail==='corrupt')throw Error('Staging fehlt oder beschädigt');return clone(staged.g)},async clear(id){if(fail==='clear')throw Error('cleanup failed');if(staged?.id===id)staged=null},async discard(id){if(fail==='clear')throw Error('cleanup failed');if(staged?.id===id)staged=null}};
 const journal={async read(){return clone(record)},async save(r){if(fail==='journal')throw Error('journal failed');record=clone(r)},async transition(id,status){if(fail==='journal-clear')throw Error('journal clear failed');if(!record||record.id!==id||record.status!=='pending')throw Error('invalid transition');record.status=status},async clear(){if(fail==='journal-clear')throw Error('journal clear failed');record=null}};
 const lock=fn=>fn(),target={photos:[{id:1,blob:new Blob(['new'],{type:'image/png'})}],documents:[{id:'d',blob:new Blob(['new'],{type:'text/plain'})}],household:{data:'new'}};
 return {api:create({staging,journal,adapters,lock}),state,staging,journal,target,fail:v=>fail=v,get writes(){return writes},get record(){return record},get staged(){return staged}};
}
const restore=f=>f.api.restore({id:'run_1',payload:{},inspect:async()=>f.target});
test('successful restore updates all stores and cleans staging',async()=>{
 const f=fixture();assert.deepEqual(await restore(f),{restored:true});assert.equal(f.state.household.data,'new');assert.equal(f.record,null);assert.equal(f.staged,null);
});
test('rejected validation performs no writes',async()=>{
 const f=fixture();await assert.rejects(f.api.restore({id:'run_1',inspect:async()=>({})}),/Ungültige Restore-Daten/);assert.equal(f.writes,0);
});
test('failed stage performs no writes',async()=>{
 const f=fixture();f.fail('stage');await assert.rejects(restore(f),/stage failed/);assert.equal(f.writes,0);
});
test('failed journal save performs no writes',async()=>{
 const f=fixture();f.fail('journal');await assert.rejects(restore(f),/journal failed/);assert.equal(f.writes,0);
});
test('failed replacement rolls back all stores',async()=>{
 const f=fixture();f.fail('documents');await assert.rejects(restore(f),/Rücksetzung unvollständig/);assert.equal(f.record.status,'pending');assert.ok(f.staged);
});
test('corrupt staging blocks recovery before writes',async()=>{
 const f=fixture();f.fail('journal-clear');await assert.rejects(restore(f),/journal clear failed/);
 const before=f.writes;f.fail('corrupt');await assert.rejects(f.api.recover(),/Staging fehlt oder beschädigt/);assert.equal(f.writes,before);
});
test('open journal blocks new restore',async()=>{
 const f=fixture();f.fail('journal-clear');await assert.rejects(restore(f),/journal clear failed/);
 f.fail(null);await assert.rejects(restore(f),/Offenes Recovery-Journal/);
});
test('recovery with empty journal is a no-op',async()=>{
 const f=fixture();assert.deepEqual(await f.api.recover(),{recovered:false});assert.equal(f.writes,0);
});

test('native document file shape fails closed before staging and writes',async()=>{
 const f=fixture();f.state.documents=[{id:'d',file:new Blob(['old'],{type:'text/plain'})}];
 await assert.rejects(restore(f),/Binär-Snapshot-Adapter nicht kompatibel/);
 assert.equal(f.writes,0);assert.equal(f.staged,null);assert.equal(f.record,null);
});

test('staging readback failure stops before journal and production writes',async()=>{
 const f=fixture();f.fail('corrupt');
 await assert.rejects(restore(f),/Staging fehlt oder beschädigt/);
 assert.equal(f.writes,0);assert.equal(f.record,null);assert.ok(f.staged);
});
test('successful recovery after interrupted journal cleanup restores original values',async()=>{
 const f=fixture();f.fail('journal-clear');
 await assert.rejects(restore(f),/journal clear failed/);
 f.fail(null);
 assert.deepEqual(await f.api.recover(),{recovered:true});
 assert.equal(f.state.household.data,'old');
 assert.equal(await f.state.photos[0].blob.text(),'old');
 assert.equal(await f.state.documents[0].blob.text(),'old');
 assert.equal(f.record,null);assert.equal(f.staged,null);
});
test('cleanup error leaves cleanup journal for retry',async()=>{
 const f=fixture();f.fail('clear');
 await assert.rejects(restore(f),/cleanup failed/);
 assert.equal(f.state.household.data,'new');
 assert.equal(f.record.status,'cleanup');assert.ok(f.staged);
 f.fail(null);assert.deepEqual(await f.api.recover(),{recovered:false,cleaned:true});assert.equal(f.record,null);assert.equal(f.staged,null);
});

test('cleanup journal resumes after staged bytes were already removed',async()=>{
 const f=fixture();f.fail('clear');await assert.rejects(restore(f),/cleanup failed/);
 f.fail(null);await f.staging.discard('run_1');
 assert.deepEqual(await f.api.recover(),{recovered:false,cleaned:true});
 assert.equal(f.record,null);assert.equal(f.state.household.data,'new');
});
