'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,DB,STORE,validate}=require('../public-demo/backup-v4-photo-adapter.js');
const photo=(id=1,text='fake')=>({id,blob:new Blob([text],{type:'image/png'})});
test('real production DB and store names are used',()=>{assert.equal(DB,'haushaltsapp-demo-receipts-v1');assert.equal(STORE,'images')});
test('synthetic photo accepted',()=>assert.doesNotThrow(()=>validate([photo()])));
test('duplicate photo IDs rejected',()=>assert.throws(()=>validate([photo(1),photo(1)]),/Ungültiges Foto/));
test('invalid photo IDs rejected',()=>{assert.throws(()=>validate([photo(-1)]),/Ungültiges Foto/);assert.throws(()=>validate([photo('x')]),/Ungültiges Foto/)});
test('unsupported MIME rejected',()=>assert.throws(()=>validate([{id:1,blob:new Blob(['x'],{type:'application/pdf'})}]),/Ungültiges Foto/));
test('zero bytes and oversized photos rejected',()=>{assert.throws(()=>validate([{id:1,blob:new Blob([],{type:'image/png'})}]),/Ungültiges Foto/);assert.throws(()=>validate([{id:1,blob:new Blob([new Uint8Array(5*1024*1024+1)],{type:'image/png'})}]),/Ungültiges Foto/)});
test('more than 100 photos rejected',()=>assert.throws(()=>validate(Array.from({length:101},(_,i)=>photo(i+1))),/Fotoanzahl/));
test('missing IndexedDB fails closed',()=>assert.throws(()=>create(),/IndexedDB/));
test('invalid replacement fails before opening IndexedDB',async()=>{
 let opened=0;const adapter=create({indexedDB:{open(){opened++;throw Error('should not open')}}});
 await assert.rejects(adapter.replace([photo(-1)]),/Ungültiges Foto/);
 assert.equal(opened,0);
});
