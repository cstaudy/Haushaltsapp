'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {restore,recover}=require('../public-demo/backup-v4-recovery.js');
const clone=x=>structuredClone(x);
const old=()=>({photos:['old-p'],documents:['old-d'],household:{data:{old:true},archive:[]}});
const fresh=()=>({data:{new:true},archive:[],photos:['new-p'],documents:['new-d']});
function fixture(opts={}){
 const state=old(),events=[];let saved=null;const counts={};
 const adapters=Object.fromEntries(Object.keys(state).map(key=>[key,{
  async snapshot(){events.push('snapshot:'+key);if(opts.snapshotFail===key)throw Error('snapshot');return clone(state[key])},
  async replace(value){events.push('replace:'+key);counts[key]=(counts[key]||0)+1;if(opts.failWrite===key&&counts[key]===1)throw Error('write');if(opts.failRollback===key&&counts[key]>1)throw Error('rollback');state[key]=clone(value)}
 }]));
 const journal={async read(){return clone(saved)},async save(v){events.push('save');if(opts.saveFail)throw Error('journal save');saved=clone(v)},async clear(){events.push('clear');if(opts.clearFail)throw Error('journal clear');saved=null}};
 return {state,events,adapters,journal,get record(){return saved},set record(v){saved=clone(v)}};
}
const run=x=>restore({payload:{},inspect:fresh,adapters:x.adapters,journal:x.journal});
test('success snapshots and durable journal before writes',async()=>{const x=fixture();assert.deepEqual(await run(x),{restored:true});assert.equal(x.record,null);assert.equal(x.events.indexOf('save')<x.events.indexOf('replace:photos'),true)});
test('validation error makes no storage changes',async()=>{const x=fixture();await assert.rejects(restore({payload:{},inspect:()=>{throw Error('invalid')},adapters:x.adapters,journal:x.journal}),/invalid/);assert.deepEqual(x.state,old());assert.equal(x.events.includes('save'),false)});
test('snapshot failure never creates journal or writes',async()=>{const x=fixture({snapshotFail:'documents'});await assert.rejects(run(x),/snapshot/);assert.equal(x.record,null);assert.deepEqual(x.state,old())});
test('journal save failure blocks all writes',async()=>{const x=fixture({saveFail:true});await assert.rejects(run(x),/journal save/);assert.equal(x.events.some(e=>e.startsWith('replace:')),false)});
test('write failure rolls back and clears journal',async()=>{const x=fixture({failWrite:'documents'});await assert.rejects(run(x),/zurückgesetzt/);assert.deepEqual(x.state,old());assert.equal(x.record,null)});
test('rollback failure retains journal',async()=>{const x=fixture({failWrite:'household',failRollback:'photos'});await assert.rejects(run(x),e=>e.rollbackErrors?.[0]?.store==='photos');assert.notEqual(x.record,null)});
test('pending journal blocks new restore',async()=>{const x=fixture();x.record={version:1,status:'pending',snapshots:old()};await assert.rejects(run(x),/Offenes Recovery-Journal/);assert.deepEqual(x.state,old())});
test('recover interrupted write using persisted snapshots',async()=>{const x=fixture();x.record={version:1,status:'pending',snapshots:old()};x.state.photos=['interrupted'];x.state.household={data:{partial:true},archive:[]};assert.deepEqual(await recover(x),{recovered:true});assert.deepEqual(x.state,old());assert.equal(x.record,null)});
test('recover without journal is no-op',async()=>{const x=fixture();assert.deepEqual(await recover(x),{recovered:false});assert.deepEqual(x.state,old())});
test('invalid journal blocks recovery without changes',async()=>{const x=fixture();x.record={version:999,status:'pending'};await assert.rejects(recover(x),/Unbekanntes/);assert.deepEqual(x.state,old());assert.notEqual(x.record,null)});

test('incomplete recovery snapshots fail closed before any writes',async()=>{
 const x=fixture();
 x.record={version:1,status:'pending',snapshots:{photos:['old-p'],documents:['old-d'],household:{data:{old:true}}}};
 await assert.rejects(recover(x),/Unbekanntes Recovery-Journal/);
 assert.deepEqual(x.state,old());
 assert.equal(x.events.some(e=>e.startsWith('replace:')),false);
 assert.notEqual(x.record,null);
});
test('malformed photo snapshot fails closed without partial rollback',async()=>{
 const x=fixture();
 x.record={version:1,status:'pending',snapshots:{photos:{invalid:true},documents:['old-d'],household:{data:{old:true},archive:[]}}};
 await assert.rejects(recover(x),/Unbekanntes Recovery-Journal/);
 assert.equal(x.events.some(e=>e.startsWith('replace:')),false);
 assert.notEqual(x.record,null);
});

test('failed rollback retains journal and later retry restores all snapshots',async()=>{
 const x=fixture({failWrite:'household'});
 const originalReplace=x.adapters.photos.replace;
 let photoCalls=0;
 x.adapters.photos.replace=async value=>{
  photoCalls++;
  if(photoCalls===2)throw Error('one-time rollback failure');
  return originalReplace(value);
 };
 await assert.rejects(run(x),/Rücksetzung unvollständig/);
 assert.notEqual(x.record,null);
 await assert.rejects(run(x),/Offenes Recovery-Journal/);
 assert.deepEqual(await recover(x),{recovered:true});
 assert.deepEqual(x.state,old());
 assert.equal(x.record,null);
});
test('recovery write failure retains journal and subsequent retry succeeds',async()=>{
 const x=fixture({failWrite:'documents'});
 x.record={version:1,status:'pending',snapshots:old()};
 x.state.photos=['partial-photo'];
 await assert.rejects(recover(x),/Rücksetzung unvollständig/);
 assert.notEqual(x.record,null);
 assert.deepEqual(await recover(x),{recovered:true});
 assert.deepEqual(x.state,old());
 assert.equal(x.record,null);
});

test('journal clear failure after writes rolls back and retains journal for retry',async()=>{
 const x=fixture({clearFail:true});
 await assert.rejects(run(x),/journal clear/);
 assert.deepEqual(x.state,old());
 assert.notEqual(x.record,null);
 await assert.rejects(run(x),/Offenes Recovery-Journal/);
});
test('concurrent restore and recovery cannot interleave writes',async()=>{
 const x=fixture();
 let release,entered=false;
 const inspect=()=>new Promise(resolve=>{entered=true;release=()=>resolve(fresh())});
 const restoring=restore({payload:{},inspect,adapters:x.adapters,journal:x.journal});
 await Promise.resolve();
 while(!entered)await Promise.resolve();
 await assert.rejects(recover({adapters:x.adapters,journal:x.journal}),/Recovery-Vorgang läuft bereits/);
 release();
 assert.deepEqual(await restoring,{restored:true});
 assert.equal(x.record,null);
});
