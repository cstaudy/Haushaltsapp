'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-receipts-')),'db.sqlite');
const {server}=require('./server');
test('receipts survive lost responses and deletes, remain private, and reject malformed keys',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(method,p,token,body)=>{
  const res=await fetch(base+p,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  return {status:res.status,data:await res.json()};
 };
 const key=()=>crypto.randomUUID();
 try{
  const pw='long-password-for-tests';
  for(const email of ['receipt-a@example.test','receipt-b@example.test'])assert.equal((await call('POST','/auth/register',null,{email,password:pw})).status,201);
  const a=(await call('POST','/auth/login',null,{email:'receipt-a@example.test',password:pw})).data.token;
  const b=(await call('POST','/auth/login',null,{email:'receipt-b@example.test',password:pw})).data.token;
  const createKey=key(),updateKey=key(),deleteKey=key(),unknownKey=key();
  const made=await call('POST','/personal-entries',a,{request_id:createKey,amount_cents:1200,booked_on:'2026-11-19'});
  assert.equal(made.status,201);
  const url='/personal-entries/'+made.data.id;
  assert.equal((await call('PATCH',url,a,{request_id:updateKey,expected_version:1,amount_cents:1800})).status,200);
  assert.equal((await call('POST',url+'/delete',a,{request_id:deleteKey,expected_version:2})).status,200);
  const keys=[createKey,updateKey,deleteKey,unknownKey];
  assert.equal((await call('POST','/sync/receipts',null,{request_ids:keys})).status,401);
  const own=await call('POST','/sync/receipts',a,{request_ids:keys});
  assert.equal(own.status,200);assert.deepEqual(own.data.acknowledged,[createKey,updateKey,deleteKey]);
  const other=await call('POST','/sync/receipts',b,{request_ids:keys});
  assert.equal(other.status,200);assert.deepEqual(other.data.acknowledged,[]);
  const hid=(await call('POST','/households',a,{name:'Receipts household'})).data.id;
  const sharedCreate=key(),sharedEdit=key(),sharedDelete=key();
  const shared=await call('POST',`/households/${hid}/entries`,a,{request_id:sharedCreate,visibility:'shared',amount_cents:500,booked_on:'2026-11-19'});
  assert.equal(shared.status,201);
  const entry=`/households/${hid}/entries/${shared.data.id}`;
  assert.equal((await call('PATCH',entry,a,{request_id:sharedEdit,expected_version:1,amount_cents:800})).status,200);
  assert.equal((await call('POST',entry+'/delete',a,{request_id:sharedDelete,expected_version:2})).status,200);
  assert.deepEqual((await call('POST','/sync/receipts',a,{request_ids:[sharedCreate,sharedEdit,sharedDelete]})).data.acknowledged,[sharedCreate,sharedEdit,sharedDelete]);
  assert.deepEqual((await call('POST','/sync/receipts',b,{request_ids:[sharedCreate,sharedEdit,sharedDelete]})).data.acknowledged,[]);
  for(const bad of [[createKey,createKey],[null],[undefined],['bad'],Array(101).fill(unknownKey),{},'bad']){
   assert.equal((await call('POST','/sync/receipts',a,{request_ids:bad})).status,400);
  }
  assert.deepEqual((await call('POST','/sync/receipts',a,{request_ids:[]})).data.acknowledged,[]);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
