'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {restore}=require('../public-demo/backup-v4-restore.js');
const clone=x=>structuredClone(x);
const initial=()=>({photos:['old-photo'],documents:['old-doc'],household:{data:{old:true},archive:[]}});
const target=()=>({data:{new:true},archive:[],photos:['new-photo'],documents:['new-doc']});
function setup({failSnapshot,failWrite,failRollback}={}){
 const state=initial(),calls=[],count={};
 const adapters=Object.fromEntries(Object.keys(state).map(k=>[k,{async snapshot(){calls.push('snapshot:'+k);if(k===failSnapshot)throw Error('snapshot failed');return clone(state[k])},async replace(v){calls.push('replace:'+k);count[k]=(count[k]||0)+1;if(k===failWrite&&count[k]===1)throw Error('write failed');if(k===failRollback&&count[k]>1)throw Error('rollback failed');state[k]=clone(v)}}]));
 return {state,calls,adapters};
}
test('success: all three stores replaced after snapshots',async()=>{const x=setup();assert.deepEqual(await restore({payload:{},inspect:target,adapters:x.adapters}),{restored:true});assert.deepEqual(x.state,{photos:['new-photo'],documents:['new-doc'],household:{data:{new:true},archive:[]}});assert.equal(x.calls.slice(0,3).every(s=>s.startsWith('snapshot:')),true)});
test('validation failure leaves stores untouched',async()=>{const x=setup();await assert.rejects(restore({payload:{},inspect:()=>{throw Error('invalid')},adapters:x.adapters}),/invalid/);assert.deepEqual(x.state,initial());assert.equal(x.calls.length,0)});
test('snapshot failure leaves stores untouched',async()=>{const x=setup({failSnapshot:'documents'});await assert.rejects(restore({payload:{},inspect:target,adapters:x.adapters}),/snapshot failed/);assert.deepEqual(x.state,initial());assert.equal(x.calls.some(c=>c.startsWith('replace:')),false)});
test('failure on last store rolls back all attempted stores',async()=>{const x=setup({failWrite:'household'});await assert.rejects(restore({payload:{},inspect:target,adapters:x.adapters}),/zurückgesetzt/);assert.deepEqual(x.state,initial())});
test('failure on first store rolls back first attempted store',async()=>{const x=setup({failWrite:'photos'});await assert.rejects(restore({payload:{},inspect:target,adapters:x.adapters}),/zurückgesetzt/);assert.deepEqual(x.state,initial())});
test('rollback failure explicitly reported',async()=>{const x=setup({failWrite:'household',failRollback:'photos'});await assert.rejects(restore({payload:{},inspect:target,adapters:x.adapters}),e=>e.rollbackErrors?.[0]?.store==='photos')});
test('invalid adapters rejected without writes',async()=>{await assert.rejects(restore({payload:{},inspect:target,adapters:{}}),/Konfiguration/)});
test('invalid decoded structure rejected before snapshots',async()=>{const x=setup();await assert.rejects(restore({payload:{},inspect:()=>({data:{},archive:[],photos:[]}),adapters:x.adapters}),/unvollständig/);assert.equal(x.calls.length,0)});
test('complete v4 restore includes outbox and conflicts atomically',async()=>{const x=setup();const state={outbox:['old'],conflicts:['old-conflict']};const extra={outbox:{snapshot:async()=>state.outbox.slice(),replace:async v=>{state.outbox=v.slice()}},conflicts:{snapshot:async()=>state.conflicts.slice(),replace:async v=>{state.conflicts=v.slice()}}};await restore({payload:{},inspect:async()=>({data:{},archive:[],photos:[],documents:[],outbox:['new'],conflicts:['new-conflict']}),adapters:{...x.adapters,...extra}});assert.deepEqual(state,{outbox:['new'],conflicts:['new-conflict']})});
