'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {valid,create,DB}=require('../public-demo/backup-v4-journal-v2.js');
const record=()=>({version:2,status:'pending',id:'run_1',snapshots:{household:{current:null,previous:null,archive:null},photos:'staged',documents:'staged'}});
test('valid pending journal accepted',()=>assert.doesNotThrow(()=>valid(record())));
test('valid cleanup journal accepted',()=>{const r=record();r.status='cleanup';assert.doesNotThrow(()=>valid(r))});
test('V1 journal rejected',()=>{const r=record();r.version=1;assert.throws(()=>valid(r),/Ungültiges/)});
test('unknown fields and invalid ID rejected',()=>{const r=record();r.extra=true;assert.throws(()=>valid(r),/Ungültiges/);const b=record();b.id='../x';assert.throws(()=>valid(b),/Ungültiges/)});
test('binary payload rejected',()=>{const r=record();r.snapshots.household.data=new Blob(['secret']);assert.throws(()=>valid(r),/nicht unterstützte/)});
test('cyclic snapshot rejected',()=>{const r=record();r.snapshots.household.self=r.snapshots.household;assert.throws(()=>valid(r),/Zyklen/)});
test('large snapshot rejected',()=>{const r=record();r.snapshots.household.data='x'.repeat(1048577);assert.throws(()=>valid(r),/zu groß/)});
test('missing IndexedDB rejected',()=>assert.throws(()=>create(),/IndexedDB/));
test('V2 database is separate from V1',()=>assert.equal(DB,'haushaltsapp-demo-restore-journal-v2'));

test('undefined values rejected rather than silently dropped by JSON',()=>{
 const r=record();r.snapshots.household.data=undefined;
 assert.throws(()=>valid(r),/nicht unterstützte/);
});
test('sparse household arrays rejected',()=>{
 const r=record();r.snapshots.household.items=new Array(2);
 assert.throws(()=>valid(r),/Array-Lücken/);
});
test('array extra enumerable properties rejected',()=>{
 const r=record();const a=[1];a.extra='hidden';r.snapshots.household.items=a;
 assert.throws(()=>valid(r),/Array-Felder/);
});
test('accessor properties rejected',()=>{
 const r=record();Object.defineProperty(r.snapshots.household,'secret',{enumerable:true,get(){return 'secret'}});
 assert.throws(()=>valid(r),/Zugriffsfunktionen/);
});

test('non-enumerable snapshot properties are rejected',()=>{
 const r=record();Object.defineProperty(r.snapshots.household,'secret',{value:'hidden',enumerable:false});
 assert.throws(()=>valid(r),/versteckte Felder/);
});
test('symbol-keyed snapshot properties are rejected',()=>{
 const r=record();r.snapshots.household[Symbol('secret')]='hidden';
 assert.throws(()=>valid(r),/versteckte Felder/);
});
test('array index getters are rejected without invoking them',()=>{
 const r=record();const a=[1];let invoked=false;
 Object.defineProperty(a,'0',{enumerable:true,configurable:true,get(){invoked=true;throw Error('getter ran')}});
 r.snapshots.household.items=a;
 assert.throws(()=>valid(r),/Zugriffsfunktionen/);
 assert.equal(invoked,false);
});
test('non-enumerable array properties are rejected',()=>{
 const r=record();const a=[1];Object.defineProperty(a,'hidden',{value:2,enumerable:false});
 r.snapshots.household.items=a;
 assert.throws(()=>valid(r),/versteckte Felder/);
});

test('journal envelope getter is rejected without executing',()=>{
 const r=record();let invoked=false;
 Object.defineProperty(r,'status',{enumerable:true,get(){invoked=true;throw Error('getter executed')}});
 assert.throws(()=>valid(r),/Ungültiges V2-Journal/);
 assert.equal(invoked,false);
});
test('snapshot envelope getter is rejected without executing',()=>{
 const r=record();let invoked=false;
 Object.defineProperty(r.snapshots,'photos',{enumerable:true,get(){invoked=true;throw Error('getter executed')}});
 assert.throws(()=>valid(r),/Ungültiges V2-Journal/);
 assert.equal(invoked,false);
});
test('journal envelope symbol field is rejected',()=>{
 const r=record();r[Symbol('secret')]=1;
 assert.throws(()=>valid(r),/Ungültiges V2-Journal/);
});
test('snapshot envelope non-enumerable fields are rejected',()=>{
 const r=record();Object.defineProperty(r.snapshots,'hidden',{value:1,enumerable:false});
 assert.throws(()=>valid(r),/Ungültiges V2-Journal/);
});
