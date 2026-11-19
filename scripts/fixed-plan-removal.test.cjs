'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {remove}=require('../public-demo/fixed-plan-removal.js');
test('removing one plan preserves all real transactions and unrelated plans',()=>{
 const state={fixed:[{id:12,label:'Abo',amount:1299},{id:112,label:'Miete',amount:70000}],entries:[{id:1,fixedId:12,amount:1299},{id:2,fixedId:112,amount:70000},{id:3,fixedId:null,amount:300}],contractPaymentAssignments:{'1':{fixedId:12,month:'2026-11'},'2':{fixedId:112,month:'2026-11'}}};
 const result=remove(state,12);
 assert.deepEqual(result.fixed.map(x=>x.id),[112]);
 assert.deepEqual(result.entries.map(x=>x.amount),[1299,70000,300]);
 assert.deepEqual(result.entries.map(x=>x.fixedId),[null,112,null]);
 assert.deepEqual(Object.keys(result.contractPaymentAssignments),['2']);
 assert.equal(state.fixed.length,2);assert.equal(state.entries[0].fixedId,12);
});
test('missing plan cannot change state',()=>{const state={fixed:[],entries:[]};assert.throws(()=>remove(state,12),/nicht vorhanden/);assert.deepEqual(state,{fixed:[],entries:[]})});
test('only exact matching IDs are removed',()=>{const state={fixed:[{id:12},{id:112}],entries:[{id:1,fixedId:112}],contractPaymentAssignments:{'12':{fixedId:112},'112':{fixedId:12}}};const r=remove(state,12);assert.equal(r.entries[0].fixedId,112);assert.deepEqual(Object.keys(r.contractPaymentAssignments),['12'])});
