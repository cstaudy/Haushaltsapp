'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-accounts-')),'accounts.sqlite');
const {server}=require('./server');

test('household accounts enforce visibility, ownership transfer and optimistic concurrency',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=`http://127.0.0.1:${server.address().port}`;
 const call=async(method,endpoint,payload,token)=>{const response=await fetch(base+endpoint,{method,headers:{'content-type':'application/json',...(token?{authorization:`Bearer ${token}`}:{})},...(payload===undefined?{}:{body:JSON.stringify(payload)})});return {status:response.status,data:await response.json()}};
 try{
  const password='accounts-test-password-123';
  assert.equal((await call('POST','/auth/register',{email:'accounts-a@example.test',password})).status,201);
  assert.equal((await call('POST','/auth/register',{email:'accounts-b@example.test',password})).status,201);
  const a=(await call('POST','/auth/login',{email:'accounts-a@example.test',password})).data.token;
  const b=(await call('POST','/auth/login',{email:'accounts-b@example.test',password})).data.token;
  const household=(await call('POST','/households',{name:'Synthetischer Haushalt'},a)).data.id;
  const invite=await call('POST',`/households/${household}/invitations`,{method:'code'},a);
  assert.equal(invite.status,201);
  assert.equal((await call('POST','/invitations/accept',{token:invite.data.development_token},b)).status,200);
  const privateAccount=(await call('POST',`/households/${household}/accounts`,{name:'Privates Testkonto',balance_cents:12345,as_of:'2026-11-28',visibility:'private'},a)).data;
  const sharedAccount=(await call('POST',`/households/${household}/accounts`,{name:'Gemeinsames Testkonto',balance_cents:5000,as_of:'2026-11-28',visibility:'shared'},a)).data;
  assert.equal(privateAccount.visibility,'private');
  assert.equal((await call('GET',`/households/${household}/accounts`,undefined,b)).data.length,1);
  assert.equal((await call('PATCH',`/households/${household}/accounts/${privateAccount.id}`,{name:'Fremder Zugriff',expected_version:1},b)).status,403);
  const madeShared=await call('PATCH',`/households/${household}/accounts/${privateAccount.id}`,{visibility:'shared',expected_version:1},a);
  assert.equal(madeShared.status,200);
  assert.equal((await call('GET',`/households/${household}/accounts`,undefined,b)).data.length,2);
  assert.equal((await call('PATCH',`/households/${household}/accounts/${sharedAccount.id}`,{balance_cents:6000,expected_version:1},b)).status,403);
  assert.equal((await call('PATCH',`/households/${household}/accounts/${sharedAccount.id}`,{balance_cents:6000,expected_version:1},a)).status,200);
  assert.equal((await call('PATCH',`/households/${household}/accounts/${sharedAccount.id}`,{balance_cents:7000,expected_version:1},a)).status,409);
  assert.equal((await call('POST',`/households/${household}/transfer`,{user_id:(await call('GET','/me',undefined,b)).data.id},a)).status,200);
  assert.equal((await call('GET',`/households/${household}`,undefined,a)).status,404);
  assert.equal((await call('POST',`/households/${household}/leave`,{},a)).status,200);
  assert.equal((await call('GET',`/households/${household}/accounts`,undefined,a)).status,403);
  const remaining=await call('GET',`/households/${household}/accounts`,undefined,b);
  assert.equal(remaining.status,200);
  assert.equal(remaining.data.find(item=>item.name==='Gemeinsames Testkonto').balance_cents,6000);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
