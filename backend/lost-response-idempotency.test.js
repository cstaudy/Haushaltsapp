'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-lost-response-'));
process.env.DB_PATH=path.join(folder,'test.sqlite');
const {server}=require('./server');
test('lost POST response: receipt acknowledges server commit and duplicate key cannot create a second booking',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(method,url,token,body)=>{
  const response=await fetch(base+url,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:response.status,data:await response.json()};
 };
 try{
  const email='lost-response@example.test',password='test-password-only-12345',request_id=crypto.randomUUID();
  assert.equal((await call('POST','/auth/register',null,{email,password})).status,201);
  const token=(await call('POST','/auth/login',null,{email,password})).data.token;
  const payload={request_id,amount_cents:275,booked_on:'2026-11-21',merchant:'SYNTHETIC LOST RESPONSE'};
  // Simulate client losing the first HTTP response: deliberately ignore its body.
  const committed=await call('POST','/personal-entries',token,payload);
  assert.equal(committed.status,201);
  const receipts=await call('POST','/sync/receipts',token,{request_ids:[request_id]});
  assert.equal(receipts.status,200);
  assert.deepEqual(receipts.data.acknowledged,[request_id]);
  const retry=await call('POST','/personal-entries',token,payload);
  assert.ok([200,201].includes(retry.status),'same idempotency key must be accepted without duplication');
  const listed=await call('GET','/personal-entries',token);
  assert.equal(listed.status,200);
  assert.equal(listed.data.filter(e=>e.request_id===request_id).length,1);
  const changed=await call('POST','/personal-entries',token,{...payload,amount_cents:999});
  assert.ok(changed.status>=400,'same request ID with altered payload must not overwrite the committed booking');
  const after=await call('GET','/personal-entries',token);
  assert.equal(after.data.filter(e=>e.request_id===request_id).length,1);
  assert.equal(after.data.find(e=>e.request_id===request_id).amount_cents,275);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(folder,{recursive:true,force:true});
 }
});
