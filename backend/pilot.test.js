'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-pilot-')),'pilot.sqlite');
process.env.PILOT_ALLOWED_EMAILS='owner@example.test,partner@example.test';
const {server}=require('./server');
test('closed pilot: only two approved identities can register, log in and join',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(method,url,data,token){const response=await fetch(base+url,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});return {status:response.status,data:await response.json()}}
 try{
  const password='example-secure-password-123';
  for(const email of ['owner@example.test','partner@example.test'])assert.equal((await call('POST','/auth/register',{email,password})).status,201);
  assert.equal((await call('POST','/auth/register',{email:'stranger@example.test',password})).status,403);
  assert.equal((await call('POST','/auth/login',{email:'stranger@example.test',password})).status,403);
  const owner=(await call('POST','/auth/login',{email:'owner@example.test',password})).data.token;
  const partner=(await call('POST','/auth/login',{email:'partner@example.test',password})).data.token;
  const household=(await call('POST','/households',{name:'Privater Test'},owner)).data.id;
  assert.equal((await call('POST','/households',{name:'Zweiter Haushalt'},owner)).status,409);
  assert.equal((await call('POST','/households',{name:'Fremder Haushalt'},partner)).status,409);
  assert.equal((await call('POST',`/households/${household}/invitations`,{method:'code'},owner)).status,403);
  assert.equal((await call('POST',`/households/${household}/invitations`,{method:'email',email:'stranger@example.test'},owner)).status,403);
  const invitation=(await call('POST',`/households/${household}/invitations`,{method:'email',email:'partner@example.test'},owner));
  assert.equal(invitation.status,201);
  assert.equal((await call('POST','/invitations/accept',{token:invitation.data.development_token},partner)).status,200);
  const privateWrite=await call('POST','/personal-entries',{amount_cents:-1250,booked_on:'2026-11-16',merchant:'Nur privat'},owner);
  assert.equal(privateWrite.status,201);
  const ownerPrivate=await call('GET','/personal-entries',null,owner);
  const partnerPrivate=await call('GET','/personal-entries',null,partner);
  assert.equal(ownerPrivate.status,200);assert.equal(partnerPrivate.status,200);
  assert.equal(ownerPrivate.data.some(entry=>entry.id===privateWrite.data.id),true);
  assert.equal(partnerPrivate.data.some(entry=>entry.id===privateWrite.data.id),false,'private booking must never leak to partner');
  const sharedWrite=await call('POST',`/households/${household}/entries`,{amount_cents:-2000,booked_on:'2026-11-16',visibility:'shared',merchant:'Gemeinsam'},owner);
  assert.equal(sharedWrite.status,201);
  const partnerShared=await call('GET',`/households/${household}/entries`,null,partner);
  assert.equal(partnerShared.status,200);
  assert.equal(partnerShared.data.some(entry=>entry.id===sharedWrite.data.id),true,'explicitly shared booking must be visible to partner');
  const members=await call('GET',`/households/${household}/members`,null,owner);
  assert.equal(members.status,200);assert.equal(members.data.length,2);
  const discreet=await call('POST',`/households/${household}/entries`,{amount_cents:-775,booked_on:'2026-11-16',visibility:'private_shared_funds',merchant:'Vertraulicher Händler',category:'Privat',notes:'Vertrauliche Notiz'},owner);
  assert.equal(discreet.status,201);
  const partnerMasked=(await call('GET',`/households/${household}/entries`,null,partner)).data.find(entry=>entry.id===discreet.data.id);
  const ownerFull=(await call('GET',`/households/${household}/entries`,null,owner)).data.find(entry=>entry.id===discreet.data.id);
  assert.equal(partnerMasked.amount_cents,-775,'shared-funds amount is visible');
  for(const key of ['merchant','category','notes','author_id','visibility'])assert.equal(Object.hasOwn(partnerMasked,key),false,'private metadata must be masked: '+key);
  assert.equal(ownerFull.merchant,'Vertraulicher Händler');
  const partnerId=(await call('GET','/me',null,partner)).data.id;
  assert.equal((await call('DELETE',`/households/${household}/members/${partnerId}`,null,owner)).status,200);
  assert.equal((await call('GET',`/households/${household}/entries`,null,partner)).status,403,'revoked member cannot read shared entries');
  assert.equal((await call('POST',`/households/${household}/entries`,{amount_cents:-50,booked_on:'2026-11-16',visibility:'shared'},partner)).status,403,'revoked member cannot write shared entries');
  assert.equal((await call('GET','/personal-entries',null,partner)).status,200,'revocation does not remove own private account');

  assert.equal((await call('GET','/me',null,'invalid')).status,401);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
