'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,NAME}=require('../public-demo/backup-v4-lock.js');
function fakeLocks(){
 const held=new Set();return {held,async request(name,options,fn){assert.deepEqual(options,{mode:'exclusive',ifAvailable:true});if(held.has(name))return fn(null);held.add(name);try{return await fn({name})}finally{held.delete(name)}}};
}
test('exclusive lock executes operation and returns result',async()=>{const locks=fakeLocks(),lock=create({locks});assert.equal(await lock.run(async()=>42),42);assert.equal(locks.held.size,0)});
test('second tab denied while first tab holds lock',async()=>{const locks=fakeLocks(),a=create({locks}),b=create({locks});let release;const wait=new Promise(resolve=>{release=resolve});let entered;const started=new Promise(resolve=>{entered=resolve});const first=a.run(async()=>{entered();await wait});await started;await assert.rejects(b.run(async()=>1),/anderen Tab/);release();await first});
test('same tab overlapping calls denied',async()=>{const locks=fakeLocks(),a=create({locks});let release;const wait=new Promise(resolve=>{release=resolve});let entered;const started=new Promise(resolve=>{entered=resolve});const first=a.run(async()=>{entered();await wait});await started;await assert.rejects(a.run(async()=>1),/diesem Tab/);release();await first});
test('operation failure releases lock',async()=>{const locks=fakeLocks(),a=create({locks});await assert.rejects(a.run(async()=>{throw Error('fail')}),/fail/);assert.equal(await a.run(async()=>7),7)});
test('missing API fails closed',()=>assert.throws(()=>create({}),/Web Locks API fehlt/));
test('invalid operation rejected without holding lock',async()=>{const locks=fakeLocks(),a=create({locks});await assert.rejects(a.run(null),/Restore-Funktion/);assert.equal(locks.held.size,0)});
test('custom lock names supported',async()=>{const locks=fakeLocks(),a=create({locks,name:'isolated-test'});await a.run(async()=>assert.equal(locks.held.has('isolated-test'),true));assert.equal(NAME,'haushaltsapp-demo-v4-recovery')});
