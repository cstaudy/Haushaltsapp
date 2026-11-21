import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const app=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../App.js'),'utf8');
function fromApp(name,params,values){
 const line=app.split('\n').find(row=>row.startsWith('async function '+name+'()'));
 assert.ok(line,'missing app function: '+name);
 return new Function(...params,line+'\nreturn '+name+';')(...values);
}
function deferred(){
 let resolve,reject;
 const promise=new Promise((a,b)=>{resolve=a;reject=b});
 return {promise,resolve,reject};
}

test('merchant write holds household switch lock across async SQLite lookup',async()=>{
 const lookup=deferred(),ref={current:0},seen=[],alerts=[];
 const db={runAsync:async()=>undefined,getFirstAsync:()=>lookup.promise};
 const fn=fromApp('addMerchant',
  ['search','country','otherFinancialWritesRef','getDb','setMerchant','setSearch','Alert'],
  ['Testladen','AT',ref,async()=>db,item=>seen.push(item),text=>seen.push(text),{alert:(...args)=>alerts.push(args)}]);
 const task=fn();
 assert.equal(ref.current,1,'lock must be held immediately');
 lookup.resolve({id:7,name:'Testladen'});
 await task;
 assert.equal(ref.current,0,'lock must release on success');
 assert.deepEqual(seen,[{id:7,name:'Testladen'},'']);
 assert.equal(alerts.length,0);
});

test('merchant write releases lock and reports failed SQLite save',async()=>{
 const ref={current:0},alerts=[],seen=[];
 const db={runAsync:async()=>{throw Error('DB gesperrt')},getFirstAsync:async()=>null};
 const fn=fromApp('addMerchant',
  ['search','country','otherFinancialWritesRef','getDb','setMerchant','setSearch','Alert'],
  ['Testladen','AT',ref,async()=>db,item=>seen.push(item),text=>seen.push(text),{alert:(...args)=>alerts.push(args)}]);
 await fn();
 assert.equal(ref.current,0);
 assert.deepEqual(seen,[]);
 assert.equal(alerts[0]?.[1],'DB gesperrt');
});

test('demo initialization blocks switching until seed completes and then activates demo',async()=>{
 const init=deferred(),ref={current:0},households=[],navigations=[],alerts=[],switches=[];
 const fn=fromApp('startDemo',
  ['entrySavingRef','transferSavingRef','documentImportBusyRef','otherFinancialWritesRef','Alert','ensureDemoHousehold','getDb','setHouseholds','changeHousehold','navigate'],
  [{current:false},{current:false},{current:false},ref,{alert:(...args)=>alerts.push(args)},()=>init.promise,async()=>({getAllAsync:async()=>[{id:12,name:'Demo'}]}),rows=>households.push(rows),id=>{switches.push({id,lock:ref.current});return ref.current===0},page=>navigations.push(page)]);
 const task=fn();
 assert.equal(ref.current,1,'demo seed must hold lock');
 assert.equal(switches.length,0,'cannot switch before demo seed completes');
 init.resolve(12);
 await task;
 assert.equal(ref.current,0);
 assert.deepEqual(switches,[{id:12,lock:0}]);
 assert.deepEqual(households,[[{id:12,name:'Demo'}]]);
 assert.deepEqual(navigations,['overview']);
 assert.ok(alerts.some(args=>args[0]==='Demo bereit'));
});

test('demo initialization refuses concurrent writes and unlocks after failure',async()=>{
 const ref={current:1},alerts=[],calls=[];
 const blocked=fromApp('startDemo',
  ['entrySavingRef','transferSavingRef','documentImportBusyRef','otherFinancialWritesRef','Alert','ensureDemoHousehold','getDb','setHouseholds','changeHousehold','navigate'],
  [{current:false},{current:false},{current:false},ref,{alert:(...args)=>alerts.push(args)},()=>{calls.push('init');return 12},async()=>({}),()=>{},()=>true,()=>{}]);
 await blocked();
 assert.equal(ref.current,1,'other active write must remain locked');
 assert.deepEqual(calls,[],'demo seed must not run during a write');
 assert.equal(alerts[0]?.[0],'Demo');
 const fresh={current:0},failAlerts=[],switches=[];
 const failed=fromApp('startDemo',
  ['entrySavingRef','transferSavingRef','documentImportBusyRef','otherFinancialWritesRef','Alert','ensureDemoHousehold','getDb','setHouseholds','changeHousehold','navigate'],
  [{current:false},{current:false},{current:false},fresh,{alert:(...args)=>failAlerts.push(args)},async()=>{throw Error('Testfehler')},async()=>({}),()=>{},id=>{switches.push(id);return true},()=>{}]);
 await failed();
 assert.equal(fresh.current,0,'failed demo seed must release lock');
 assert.deepEqual(switches,[],'failed demo must not change household');
 assert.equal(failAlerts[0]?.[0],'Demo konnte nicht gestartet werden');
});
