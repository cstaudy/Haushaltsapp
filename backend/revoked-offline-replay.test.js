'use strict';
// Real HTTP + temporary SQLite integration test. All identities and amounts are synthetic.
// No mobile SecureStore or device queue is touched; pending payload is a local fixture.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-revoke-'));
process.env.DB_PATH=path.join(folder,'test.sqlite');
const {server}=require('./server');
test('two accounts: revoked member cannot replay queued shared write; private entry survives',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(method,url,body,token)=>{
  const response=await fetch(base+url,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:response.status,data:await response.json()};
 };
 try{
  const password='temporary-test-passphrase-12345';
  const ownerEmail='owner-revoke@example.test',memberEmail='member-revoke@example.test';
  for(const email of [ownerEmail,memberEmail])assert.equal((await call('POST','/auth/register',{email,password})).status,201);
  const owner=(await call('POST','/auth/login',{email:ownerEmail,password})).data.token;
  const member=(await call('POST','/auth/login',{email:memberEmail,password})).data.token;
  const hid=(await call('POST','/households',{name:'Synthetic shared household'},owner)).data.id;
  const invitation=(await call('POST',`/households/${hid}/invitations`,{method:'email',email:memberEmail},owner)).data;
  assert.equal((await call('POST','/invitations/accept',{token:invitation.development_token},member)).status,200);
  const privateEntry={amount_cents:321,booked_on:'2026-11-21',merchant:'PRIVATE TEST ONLY'};
  assert.equal((await call('POST','/personal-entries',privateEntry,member)).status,201);
  const queued={amount_cents:1234,booked_on:'2026-11-21',visibility:'shared',merchant:'OFFLINE QUEUED TEST',request_id:'offline_revoked_member_123456'};
  const before=await call('GET','/sync/snapshot',undefined,member);
  assert.equal(before.status,200);
  assert.equal(before.data.households.some(h=>h.id===hid),true);
  // A real offline queue is intentionally not touched: simulate the same queued HTTP payload.
  const memberId=(await call('GET','/me',undefined,member)).data.id;
  assert.equal((await call('DELETE',`/households/${hid}/members/${memberId}`,undefined,owner)).status,200);
  const denied=await call('POST',`/households/${hid}/entries`,queued,member);
  assert.equal(denied.status,403);
  const retry=await call('POST',`/households/${hid}/entries`,queued,member);
  assert.equal(retry.status,403);
  const shared=await call('GET',`/households/${hid}/entries`,undefined,owner);
  assert.equal(shared.status,200);
  assert.equal(shared.data.some(e=>e.merchant===queued.merchant),false);
  assert.equal((await call('GET',`/households/${hid}/entries`,undefined,member)).status,403);
  const after=await call('GET','/sync/snapshot',undefined,member);
  assert.equal(after.status,200);
  assert.deepEqual(after.data.households,[]);
  assert.deepEqual(after.data.shared_entries,[]);
  assert.equal(after.data.personal_entries.some(e=>e.merchant===privateEntry.merchant),true);
  assert.equal(after.data.personal_entries.some(e=>e.merchant===queued.merchant),false);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(folder,{recursive:true,force:true});
 }
});
