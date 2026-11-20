'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-journal.js');
// A minimal asynchronous IndexedDB contract fake; not a real browser test.
function fakeIDB(){
 const data=new Map();let fail=false;
 const indexedDB={open(){const req={result:null,error:null};queueMicrotask(()=>{
  const db={objectStoreNames:{contains:()=>true},createObjectStore(){},close(){},transaction(_store,mode){
   const tx={error:null,oncomplete:null,onerror:null,onabort:null,abort(){this.error=Error('aborted');queueMicrotask(()=>this.onabort?.())},objectStore(){return {
    get(k){return request(()=>data.get(k))},add(v,k){return request(()=>{if(fail)throw Error('QuotaExceededError');if(data.has(k))throw Error('ConstraintError');data.set(k,structuredClone(v));return k})},delete(k){return request(()=>{data.delete(k)})}
   }}};
   function request(fn){const r={result:null,error:null,onsuccess:null,onerror:null};queueMicrotask(()=>{try{r.result=fn();r.onsuccess?.();queueMicrotask(()=>tx.oncomplete?.())}catch(e){r.error=e;tx.error=e;r.onerror?.();queueMicrotask(()=>tx.onerror?.())}});return r}
   return tx
  }};
  req.result=db;req.onsuccess?.()
 });return req}};
 return {indexedDB,failWrites:v=>{fail=v},data};
}
const record=()=>({version:1,status:'pending',snapshots:{photos:[],documents:[],household:{data:{},archive:[]}}});
test('read empty journal',async()=>{const x=fakeIDB();assert.equal(await create(x).read(),null)});
test('save and read after creating a second adapter',async()=>{const x=fakeIDB();await create(x).save(record());assert.deepEqual(await create(x).read(),record())});
test('clear removes journal',async()=>{const x=fakeIDB(),j=create(x);await j.save(record());await j.clear();assert.equal(await j.read(),null)});
test('write failure rejects and does not report success',async()=>{const x=fakeIDB(),j=create(x);x.failWrites(true);await assert.rejects(j.save(record()),/QuotaExceededError/);assert.equal(await j.read(),null)});
test('invalid record rejected before write',async()=>{const x=fakeIDB();await assert.rejects(create(x).save({status:'wrong'}),/Ungültiges/);assert.equal(x.data.size,0)});
test('missing IndexedDB rejected',()=>assert.throws(()=>create({}),/nicht verfügbar/));

test('blocked database open rejects and closes late success connection',async()=>{
 let request,closed=0;
 const indexedDB={open(){request={result:{close(){closed++}},error:null};queueMicrotask(()=>request.onblocked?.());return request}};
 const journal=create({indexedDB});
 await assert.rejects(journal.read(),/blockiert/);
 request.onsuccess();
 assert.equal(closed,1);
});
test('synchronous open exception rejects',async()=>{
 const journal=create({indexedDB:{open(){throw Error('open denied')}}});
 await assert.rejects(journal.read(),/open denied/);
});

test('incomplete snapshots are rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const incomplete=record();delete incomplete.snapshots.documents;
 await assert.rejects(create({indexedDB}).save(incomplete),/Ungültiges Journal/);
});
test('oversized journal is rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const large=record();large.snapshots.photos=['x'.repeat(17*1024*1024)];
 await assert.rejects(create({indexedDB}).save(large),/Journal zu groß/);
});
test('cyclic journal is rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const cyclic=record();cyclic.snapshots.household.data.self=cyclic;
 await assert.rejects(create({indexedDB}).save(cyclic),/Journal nicht serialisierbar/);
});

test('Blob payload rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const r=record();r.snapshots.photos=[new Blob(['synthetic'])];
 await assert.rejects(create({indexedDB}).save(r),/Binärdaten/);
});
test('ArrayBuffer and typed array rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 for(const binary of [new ArrayBuffer(8),new Uint8Array(8),new DataView(new ArrayBuffer(8))]){
  const r=record();r.snapshots.documents=[binary];
  await assert.rejects(create({indexedDB}).save(r),/Binärdaten/);
 }
});
test('unsupported Date and Map payloads rejected before opening IndexedDB',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 for(const value of [new Date(),new Map([['a',1]])]){
  const r=record();r.snapshots.household.data=value;
  await assert.rejects(create({indexedDB}).save(r),/nicht unterstützte Daten/);
 }
});
test('shared non-cyclic references remain accepted',async()=>{
 const x=fakeIDB(),r=record(),shared={synthetic:true};
 r.snapshots.photos=[shared];r.snapshots.documents=[shared];
 await create(x).save(r);
 assert.deepEqual(await create(x).read(),r);
});

test('pending journal cannot be overwritten by a second save',async()=>{
 const x=fakeIDB(),first=record(),second=record();
 first.snapshots.household.data={original:'must survive'};
 second.snapshots.household.data={replacement:'must fail'};
 const j=create(x);
 await j.save(first);
 await assert.rejects(j.save(second),/ConstraintError/);
 assert.deepEqual(await j.read(),first);
});
test('journal can be saved again only after explicit clear',async()=>{
 const x=fakeIDB(),j=create(x);
 await j.save(record());
 await assert.rejects(j.save(record()),/ConstraintError/);
 await j.clear();
 await j.save(record());
 assert.deepEqual(await j.read(),record());
});

test('journal rejects missing household archive before opening database',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const r=record();delete r.snapshots.household.archive;
 await assert.rejects(create({indexedDB}).save(r),/Ungültiges Journal/);
});
test('journal rejects non-array photo and document snapshots before database open',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 for(const key of ['photos','documents']){
  const r=record();r.snapshots[key]={wrong:true};
  await assert.rejects(create({indexedDB}).save(r),/Ungültiges Journal/);
 }
});
test('journal rejects missing household data before database open',async()=>{
 const indexedDB={open(){throw Error('database must not be opened')}};
 const r=record();delete r.snapshots.household.data;
 await assert.rejects(create({indexedDB}).save(r),/Ungültiges Journal/);
});
