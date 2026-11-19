'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-lock.js');
const {restore,recover}=require('../public-demo/backup-v4-recovery.js');
const copy=x=>structuredClone(x);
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
test('locked restore writes all stores and clears journal',async()=>{const x=setup();assert.deepEqual(await x.a.run(()=>restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal})),{restored:true});assert.equal(x.pending,null);assert.deepEqual(x.state.photos,['new'])});
test('locked restore rolls back after a failed write',async()=>{const x=setup();x.setFail('documents');await assert.rejects(x.a.run(()=>restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal})),/zurückgesetzt/);assert.deepEqual(x.state.photos,['old']);assert.equal(x.pending,null)});
test('recover under same lock restores interrupted data',async()=>{const x=setup();await x.journal.save({version:1,status:'pending',snapshots:copy(x.state)});x.state.photos=['partial'];assert.deepEqual(await x.a.run(()=>recover({adapters:x.adapters,journal:x.journal})),{recovered:true});assert.deepEqual(x.state.photos,['old']);assert.equal(x.pending,null)});
test('second lock owner cannot start restore while first is running',async()=>{const x=setup();let release,entered;const hold=new Promise(r=>release=r),ready=new Promise(r=>entered=r);const first=x.a.run(async()=>{entered();await hold});await ready;await assert.rejects(x.b.run(()=>restore({payload:{},inspect:x.inspect,adapters:x.adapters,journal:x.journal})),/anderen Tab/);assert.deepEqual(x.state.photos,['old']);release();await first});
