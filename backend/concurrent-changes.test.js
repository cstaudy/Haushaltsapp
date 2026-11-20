'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-concurrent-')),'data.sqlite');
const {server}=require('./server');
test('two devices: stale edits and deletes never overwrite newer versions; retries are idempotent',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(method,url,token,data){
  const response=await fetch(base+url,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})});
  return {status:response.status,data:await response.json()};
 }
 const id=()=>require('node:crypto').randomUUID();
 try{
  const email='device-owner@example.test',password='very-long-password-123';
  assert.equal((await call('POST','/auth/register',null,{email,password})).status,201);
  const deviceA=(await call('POST','/auth/login',null,{email,password})).data.token;
  const deviceB=(await call('POST','/auth/login',null,{email,password})).data.token;
  const hid=(await call('POST','/households',deviceA,{name:'Two devices'})).data.id;
  for(const [kind,url,listing] of [['personal','/personal-entries','/personal-entries'],['shared',`/households/${hid}/entries`,`/households/${hid}/entries`]]){
   const create={request_id:id(),amount_cents:1000,booked_on:'2026-11-19',merchant:'Original',...(kind==='shared'?{visibility:'shared'}:{})};
   const made=await call('POST',url,deviceA,create);
   assert.equal(made.status,201,kind);
   const entryId=made.data.id;
   const endpoint=url+'/'+entryId;
   const editA={request_id:id(),expected_version:1,amount_cents:2000};
   const changed=await call('PATCH',endpoint,deviceA,editA);
   assert.equal(changed.status,200);assert.equal(changed.data.version,2);
   assert.equal((await call('PATCH',endpoint,deviceA,editA)).status,200,'same request must be safe to retry');
   const stale={request_id:id(),expected_version:1,amount_cents:9000};
   assert.equal((await call('PATCH',endpoint,deviceB,stale)).status,409,'stale edit rejected');
   const staleDelete={request_id:id(),expected_version:1};
   assert.equal((await call('POST',endpoint+'/delete',deviceB,staleDelete)).status,409,'stale delete rejected');
   let entries=(await call('GET',listing,deviceB)).data;
   assert.equal(entries.find(e=>e.id===entryId).amount_cents,2000,'newer value preserved');
   const rebased={request_id:id(),expected_version:2,amount_cents:3000};
   assert.equal((await call('PATCH',endpoint,deviceB,rebased)).status,200,'explicitly rebased change accepted');
   assert.equal((await call('PATCH',endpoint,deviceB,rebased)).status,200,'rebase retry is idempotent');
   // Backward compatibility remains explicit when strict mode is disabled.
   // Use a separate entry so the concurrent versioned-delete scenario stays intact.
   const legacyCreateKey=id();
   const legacyMade=await call('POST',url,deviceA,{
    request_id:legacyCreateKey,amount_cents:1111,booked_on:'2026-11-19',merchant:'Legacy compatibility',
    ...(kind==='shared'?{visibility:'shared'}:{})
   });
   assert.equal(legacyMade.status,201);
   const previousLegacyFlag=process.env.PHASE2_REQUIRE_VERSIONED_DELETES;
   process.env.PHASE2_REQUIRE_VERSIONED_DELETES='0';
   try{
    assert.equal((await call('DELETE',url+'/'+legacyMade.data.id,deviceA)).status,200,'legacy DELETE stays compatible when strict mode is off');
   }finally{
    if(previousLegacyFlag===undefined)delete process.env.PHASE2_REQUIRE_VERSIONED_DELETES;
    else process.env.PHASE2_REQUIRE_VERSIONED_DELETES=previousLegacyFlag;
   }
   entries=(await call('GET',listing,deviceB)).data;
   assert.equal(entries.some(e=>e.id===legacyMade.data.id),false,'legacy compatibility deletion removed only its target');
   assert.equal(entries.find(e=>e.id===entryId).version,3,'legacy compatibility deletion did not change concurrent entry');
   const legacyReceipts=await call('POST','/sync/receipts',deviceB,{request_ids:[legacyCreateKey]});
   assert.equal(legacyReceipts.status,200);
   assert.deepEqual(legacyReceipts.data.acknowledged,[legacyCreateKey],'creation receipt survives legacy deletion for second device');
   const legacyDeleteRetry=await call('DELETE',url+'/'+legacyMade.data.id,deviceA);
   assert.equal(legacyDeleteRetry.status,404,'legacy DELETE is not idempotent; old clients must not blindly retry it');
   // Optional Phase-2 strict mode rejects both legacy direct DELETE routes.
   // Versioned POST /delete remains available in the same mode.
   const previousStrict=process.env.PHASE2_REQUIRE_VERSIONED_DELETES;
   process.env.PHASE2_REQUIRE_VERSIONED_DELETES='1';
   try{
    assert.equal((await call('DELETE',endpoint,deviceA)).status,409,'unversioned legacy DELETE must be rejected');
    entries=(await call('GET',listing,deviceB)).data;
    assert.equal(entries.find(e=>e.id===entryId).amount_cents,3000,'rejected legacy DELETE must preserve data');
    assert.equal(entries.find(e=>e.id===entryId).version,3,'rejected legacy DELETE must preserve version');
    const staleStrictDelete={request_id:id(),expected_version:2};
    assert.equal((await call('POST',endpoint+'/delete',deviceB,staleStrictDelete)).status,409,'strict mode still rejects stale versioned deletes');
    entries=(await call('GET',listing,deviceA)).data;
    assert.equal(entries.find(e=>e.id===entryId).version,3,'stale strict-mode delete must not change version');
    assert.deepEqual((await call('POST','/sync/receipts',deviceB,{request_ids:[staleStrictDelete.request_id]})).data.acknowledged,[],'rejected strict-mode delete has no success receipt for the same account');
    const deletion={request_id:id(),expected_version:3};
    assert.equal((await call('POST',endpoint+'/delete',deviceA,deletion)).status,200,'versioned delete works with strict mode enabled');
    assert.equal((await call('POST',endpoint+'/delete',deviceA,deletion)).status,200,'lost delete response safe to retry in strict mode');
    assert.equal((await call('POST',endpoint+'/delete',deviceA,{...deletion,expected_version:2})).status,409,'reused delete request ID cannot change expected version');
    const receipts=await call('POST','/sync/receipts',deviceA,{
     request_ids:[staleStrictDelete.request_id,deletion.request_id]
    });
    assert.equal(receipts.status,200);
    assert.deepEqual(receipts.data.acknowledged,[deletion.request_id],'only committed strict-mode delete has a receipt');
    const secondSessionReceipts=await call('POST','/sync/receipts',deviceB,{request_ids:[staleStrictDelete.request_id,deletion.request_id]});
    assert.equal(secondSessionReceipts.status,200);
    assert.deepEqual(secondSessionReceipts.data.acknowledged,[deletion.request_id],'both sessions of same account see only committed delete receipt');
   }finally{
    if(previousStrict===undefined)delete process.env.PHASE2_REQUIRE_VERSIONED_DELETES;
    else process.env.PHASE2_REQUIRE_VERSIONED_DELETES=previousStrict;
   }
   assert.equal((await call('PATCH',endpoint,deviceB,{request_id:id(),expected_version:3,amount_cents:7000})).status,404);
   entries=(await call('GET',listing,deviceB)).data;
   assert.equal(entries.some(e=>e.id===entryId),false,'deleted entry never reappears');
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
});
