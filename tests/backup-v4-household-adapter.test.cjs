'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,KEYS,valid}=require('../public-demo/backup-v4-household-adapter.js');
function fixture(initial={},failKey=null){
 const map=new Map(Object.entries(initial)),storage={
  getItem:k=>map.has(k)?map.get(k):null,
  setItem(k,v){if(k===failKey)throw Error('QuotaExceededError');map.set(k,String(v))},
  removeItem(k){if(k===failKey)throw Error('StorageDenied');map.delete(k)}
 };
 return {map,adapter:create({storage})};
}
test('snapshot preserves missing keys as null',async()=>{
 const f=fixture({[KEYS.current]:'{"accounts":[]}'});
 assert.deepEqual(await f.adapter.snapshot(),{current:'{"accounts":[]}',previous:null,archive:null});
});
test('replace writes all three exact keys',async()=>{
 const f=fixture();await f.adapter.replace({current:'A',previous:'B',archive:'C'});
 assert.equal(f.map.get(KEYS.current),'A');assert.equal(f.map.get(KEYS.previous),'B');assert.equal(f.map.get(KEYS.archive),'C');
});
test('replace removes keys represented by null',async()=>{
 const f=fixture({[KEYS.current]:'A',[KEYS.previous]:'B',[KEYS.archive]:'C'});
 await f.adapter.replace({current:null,previous:null,archive:null});assert.equal(f.map.size,0);
});
test('reject missing, extra, and non-string snapshot values',()=>{
 assert.throws(()=>valid({current:'A',previous:null}),/unvollständig/);
 assert.throws(()=>valid({current:'A',previous:null,archive:null,extra:1}),/unvollständig/);
 assert.throws(()=>valid({current:4,previous:null,archive:null}),/Ungültiger/);
});
test('failed second write compensates first key',async()=>{
 const f=fixture({[KEYS.current]:'OLD'},KEYS.previous);
 await assert.rejects(f.adapter.replace({current:'NEW',previous:'NEW',archive:'NEW'}),/QuotaExceededError/);
 assert.equal(f.map.get(KEYS.current),'OLD');assert.equal(f.map.has(KEYS.archive),false);
});
test('invalid replacement does not mutate storage',async()=>{
 const f=fixture({[KEYS.current]:'OLD'});
 await assert.rejects(f.adapter.replace({current:'NEW'}),/unvollständig/);
 assert.equal(f.map.get(KEYS.current),'OLD');
});
test('missing localStorage fails closed',()=>assert.throws(()=>create({}),/Adapter fehlt/));
