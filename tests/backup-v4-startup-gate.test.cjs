'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-startup-gate.js');
test('requires recovery function',()=>assert.throws(()=>create(),/Startfunktion/));
test('writes fail closed until recovery completes',async()=>{
 let release;const gate=create({recover:()=>new Promise(resolve=>{release=resolve})});
 const guarded=gate.guard(x=>x*2);
 assert.throws(()=>guarded(2),/gesperrt/);
 const started=gate.start();await Promise.resolve();
 assert.throws(()=>guarded(2),/gesperrt/);
 release({recovered:false});await started;
 assert.equal(guarded(2),4);
});
test('concurrent start uses same recovery promise',async()=>{
 let count=0,release;const gate=create({recover:()=>{count++;return new Promise(resolve=>{release=resolve})}});
 const a=gate.start(),b=gate.start();assert.equal(a,b);
 await Promise.resolve();assert.equal(count,1);
 release({recovered:true});await a;
 await gate.start();assert.equal(count,1);
});
test('failure blocks writes and permits explicit retry',async()=>{
 let count=0;const gate=create({recover:()=>++count===1?Promise.reject(Error('corrupt')):{recovered:true}});
 await assert.rejects(gate.start(),/corrupt/);
 assert.equal(gate.status().state,'blocked');
 assert.throws(()=>gate.guard(()=>1)(),/gesperrt/);
 await gate.start();assert.equal(gate.guard(()=>1)(),1);
});
test('manual block prevents further writes',async()=>{
 const gate=create({recover:async()=>({recovered:false})});await gate.start();
 gate.block();assert.throws(()=>gate.assertReady(),/gesperrt/);
});
test('guard preserves this and arguments',async()=>{
 const gate=create({recover:async()=>null});await gate.start();
 const obj={n:3,fn:gate.guard(function(x){return this.n+x})};assert.equal(obj.fn(4),7);
});
