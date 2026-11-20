'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public-demo/backup-v4-journal.js');
const record=()=>({version:1,status:'pending',snapshots:{photos:[],documents:[],household:{data:{},archive:[]}}});
function controlled(){
 let tx,req,closed=0,throws=false;
 const db={close(){closed++},transaction(){if(throws)throw Error('transaction denied');tx={error:null,oncomplete:null,onerror:null,onabort:null,abort(){this.error=Error('aborted');queueMicrotask(()=>this.onabort?.())},objectStore(){return {add(){return request()},get(){return request()},delete(){return request()}}}};return tx}};
 function request(){req={result:undefined,error:null,onsuccess:null,onerror:null};return req}
 const indexedDB={open(){const openReq={result:db};queueMicrotask(()=>openReq.onsuccess?.());return openReq}};
 return {indexedDB,get tx(){return tx},get req(){return req},get closed(){return closed},denyTransaction(){throws=true}};
}
test('save remains pending until transaction completion',async()=>{const x=controlled(),j=create(x);let done=false;const p=j.save(record()).then(()=>done=true);await new Promise(r=>setImmediate(r));assert.equal(done,false);x.req.onsuccess();await new Promise(r=>setImmediate(r));assert.equal(done,false);x.tx.oncomplete();await p;assert.equal(done,true);assert.equal(x.closed,1)});
test('transaction abort rejects and closes connection',async()=>{const x=controlled(),j=create(x);const p=j.save(record());await new Promise(r=>setImmediate(r));x.tx.error=Error('QuotaExceededError');x.tx.onabort();await assert.rejects(p,/QuotaExceededError/);assert.equal(x.closed,1)});
test('transaction error rejects and closes connection',async()=>{const x=controlled(),j=create(x);const p=j.clear();await new Promise(r=>setImmediate(r));x.tx.error=Error('write failed');x.tx.onerror();await assert.rejects(p,/write failed/);assert.equal(x.closed,1)});
test('synchronous transaction failure rejects and closes connection',async()=>{const x=controlled();x.denyTransaction();await assert.rejects(create(x).read(),/transaction denied/);assert.equal(x.closed,1)});
test('request failure is propagated via transaction error',async()=>{const x=controlled(),j=create(x);const p=j.save(record());await new Promise(r=>setImmediate(r));x.req.error=Error('QuotaExceededError');x.req.onerror();x.tx.onerror();await assert.rejects(p,/QuotaExceededError/);assert.equal(x.closed,1)});
