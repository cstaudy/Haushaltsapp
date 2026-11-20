'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-lock.js');
const {restore,recover}=require('../public-demo/backup-v4-recovery.js');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const copy=x=>structuredClone(x);
function independentRecovery(){
 const source=fs.readFileSync(path.join(__dirname,'../public-demo/backup-v4-recovery.js'),'utf8');
 const context={module:{exports:{}}};
 vm.runInNewContext(source,context,{filename:'backup-v4-recovery.js'});
 return context.module.exports;
}
function setup(){
 const held=new Set();
 const locks={async request(name,options,fn){assert.equal(options.ifAvailable,true);if(held.has(name))return fn(null);held.add(name);try{return await fn({name})}finally{held.delete(name)}}};
 const a=create({locks}),b=create({locks}),state={photos:['old'],documents:['old'],household:{data:{old:true},archive:[]}};
 let pending=null,fail=null;
 const adapters=Object.fromEntries(Object.keys(state).map(k=>[k,{async snapshot(){return copy(state[k])},async replace(v){if(fail===k){fail=null;throw Error('injected write failure')}state[k]=copy(v)}}]));
 const journal={async read(){return copy(pending)},async save(v){pending=copy(v)},async clear(){pending=null}};
 const inspect=()=>({photos:['new'],documents:['new'],data:{new:true},archive:[]});
 return {a,b,state,adapters,journal,inspect,setFail:k=>{fail=k},get pending(){return pending}};
}
test('locked restore writes all stores and clears journal',async()=>{const x=setup();assert.deepEqual(await restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal,lock:x.a}),{restored:true});assert.equal(x.pending,null);assert.deepEqual(x.state.photos,['new'])});
test('locked restore rolls back after a failed write',async()=>{const x=setup();x.setFail('documents');await assert.rejects(restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal,lock:x.a}),/zurückgesetzt/);assert.deepEqual(x.state.photos,['old']);assert.equal(x.pending,null)});
test('recover under same lock restores interrupted data',async()=>{const x=setup();await x.journal.save({version:1,status:'pending',snapshots:copy(x.state)});x.state.photos=['partial'];assert.deepEqual(await recover({adapters:x.adapters,journal:x.journal,lock:x.a}),{recovered:true});assert.deepEqual(x.state.photos,['old']);assert.equal(x.pending,null)});
test('second lock owner cannot start restore while first is running',async()=>{const x=setup();let release,entered;const hold=new Promise(r=>release=r),ready=new Promise(r=>entered=r);const first=x.a.run(async()=>{entered();await hold});await ready;await assert.rejects(restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal,lock:x.b}),/anderen Tab/);assert.deepEqual(x.state.photos,['old']);release();await first});

test('denied second tab cannot inspect payload or access journal',async()=>{
 const x=setup();let entered,release;
 const ready=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
 const first=x.a.run(async()=>{entered();await hold});await ready;
 let inspections=0,reads=0;
 const read=x.journal.read;
 x.journal.read=async()=>{reads++;return read()};
 try{
  await assert.rejects(restore({payload:{},inspect:()=>{inspections++;return x.inspect()},adapters:x.adapters,journal:x.journal,lock:x.b}),/anderen Tab/);
  assert.equal(inspections,0);assert.equal(reads,0);
 }finally{release();await first}
});
test('second tab recovers pending journal after first releases lock',async()=>{
 const x=setup();await x.journal.save({version:1,status:'pending',snapshots:copy(x.state)});x.state.photos=['partial'];
 let entered,release;const ready=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
 const first=x.a.run(async()=>{entered();await hold});await ready;
 await assert.rejects(recover({adapters:x.adapters,journal:x.journal,lock:x.b}),/anderen Tab/);
 assert.deepEqual(x.state.photos,['partial']);assert.notEqual(x.pending,null);
 release();await first;
 assert.deepEqual(await recover({adapters:x.adapters,journal:x.journal,lock:x.b}),{recovered:true});
 assert.deepEqual(x.state.photos,['old']);assert.equal(x.pending,null);
});

test('separate JS realms: held restore lock denies recovery before journal read',async()=>{
 const x=setup(),firstRealm=independentRecovery(),secondRealm=independentRecovery();
 let entered,release;const ready=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
 let journalReads=0;const read=x.journal.read;
 x.journal.read=async()=>{journalReads++;return read()};
 const first=firstRealm.restore({
  payload:{},inspect:async()=>{entered();await hold;return x.inspect()},
  adapters:x.adapters,journal:x.journal,lock:x.a
 });
 await ready;
 const count=journalReads;
 try{
  await assert.rejects(secondRealm.recover({adapters:x.adapters,journal:x.journal,lock:x.b}),/anderen Tab gesperrt/);
  assert.equal(journalReads,count,'denied independent realm must not read journal');
 }finally{release();await first}
 assert.deepEqual(x.state.photos,['new']);
 assert.equal(x.pending,null);
});
