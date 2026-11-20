'use strict';
// Phase 2 contract tests. Development server, ephemeral SQLite, synthetic accounts only.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-phase2-snapshot-'));
process.env.DB_PATH=path.join(dir,'test.sqlite');
const {server}=require('./server');

test('read-only sync contract isolates two households, redacts private details, and preserves versions',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(method,route,token,payload){
  const res=await fetch(base+route,{
   method,
   headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
   ...(payload===undefined?{}:{body:JSON.stringify(payload)})
  });
  return {status:res.status,body:await res.json()};
 }
 const password='phase2-contract-test-password';
 const id=()=>crypto.randomUUID();
 try{
  const tokens={};
  for(const name of ['owner-a','member-a','owner-b','outsider']){
   const email=name+'@example.test';
   assert.equal((await call('POST','/auth/register',null,{email,password})).status,201);
   const login=await call('POST','/auth/login',null,{email,password});
   assert.equal(login.status,200);
   tokens[name]=login.body.token;
  }
  const a=tokens['owner-a'],member=tokens['member-a'],b=tokens['owner-b'],outsider=tokens.outsider;
  assert.equal((await call('GET','/sync/snapshot')).status,401);
  assert.equal((await call('GET','/sync/snapshot','invalid-session')).status,401);
  const householdA=(await call('POST','/households',a,{name:'Haushalt Alpha'})).body.id;
  const householdB=(await call('POST','/households',b,{name:'Haushalt Beta'})).body.id;
  assert.notEqual(householdA,householdB);
  const personalA=id(),personalB=id();
  assert.equal((await call('POST','/personal-entries',a,{request_id:personalA,amount_cents:1011,booked_on:'2026-11-20',merchant:'OWNER A SECRET'})).status,201);
  assert.equal((await call('POST','/personal-entries',b,{request_id:personalB,amount_cents:2022,booked_on:'2026-11-20',merchant:'OWNER B SECRET'})).status,201);
  const sharedA=id(),privateA=id(),sharedB=id();
  const sharedEntry=(await call('POST',`/households/${householdA}/entries`,a,{request_id:sharedA,amount_cents:3033,booked_on:'2026-11-20',visibility:'shared',merchant:'SHARED A'}));
  assert.equal(sharedEntry.status,201);
  assert.equal((await call('POST',`/households/${householdA}/entries`,a,{request_id:privateA,amount_cents:4044,booked_on:'2026-11-20',visibility:'private_shared_funds',merchant:'HIDDEN A SECRET',category:'HIDDEN CATEGORY',notes:'HIDDEN NOTE'})).status,201);
  assert.equal((await call('POST',`/households/${householdB}/entries`,b,{request_id:sharedB,amount_cents:5055,booked_on:'2026-11-20',visibility:'shared',merchant:'SHARED B SECRET'})).status,201);
  const invitation=(await call('POST',`/households/${householdA}/invitations`,a,{method:'email',email:'member-a@example.test'}));
  assert.equal(invitation.status,201);
  assert.equal((await call('POST','/invitations/accept',member,{token:invitation.body.development_token})).status,200);

  const snapshot=await call('GET','/sync/snapshot',member);
  assert.equal(snapshot.status,200);
  assert.equal(snapshot.body.snapshot_version,1);
  assert.deepEqual(snapshot.body.personal_entries,[]);
  assert.deepEqual(snapshot.body.households.map(h=>h.id),[householdA]);
  assert.deepEqual(snapshot.body.shared_entries.map(h=>h.household_id),[householdA]);
  const rows=snapshot.body.shared_entries[0].entries;
  assert.equal(rows.length,2);
  const redacted=rows.find(e=>e.amount_cents===4044);
  assert.deepEqual(Object.keys(redacted).sort(),['amount_cents','booked_on','id','version']);
  assert.equal(redacted.version,1);
  const visible=rows.find(e=>e.amount_cents===3033);
  assert.equal(visible.merchant,'SHARED A');
  assert.equal(visible.version,1);
  assert.equal(Object.hasOwn(visible,'request_id'),false);
  assert.doesNotMatch(JSON.stringify(snapshot.body),/OWNER A SECRET|OWNER B SECRET|HIDDEN A SECRET|HIDDEN CATEGORY|HIDDEN NOTE|SHARED B SECRET/);

  const ownerSnapshot=await call('GET','/sync/snapshot',a);
  assert.equal(ownerSnapshot.status,200);
  assert.equal(ownerSnapshot.body.personal_entries.length,1);
  assert.equal(ownerSnapshot.body.personal_entries[0].request_id,personalA);
  assert.equal(ownerSnapshot.body.shared_entries[0].entries.find(e=>e.amount_cents===4044).merchant,'HIDDEN A SECRET');

  const otherSnapshot=await call('GET','/sync/snapshot',b);
  assert.equal(otherSnapshot.status,200);
  assert.deepEqual(otherSnapshot.body.households.map(h=>h.id),[householdB]);
  assert.equal(otherSnapshot.body.personal_entries[0].merchant,'OWNER B SECRET');
  assert.doesNotMatch(JSON.stringify(otherSnapshot.body),/OWNER A SECRET|SHARED A|HIDDEN A SECRET/);
  const unknownSnapshot=await call('GET','/sync/snapshot',outsider);
  assert.equal(unknownSnapshot.status,200);
  assert.deepEqual(unknownSnapshot.body,{snapshot_version:1,personal_entries:[],households:[],shared_entries:[]});

  // A retry receipt is visible only to the account that submitted the mutation.
  const receipt=await call('POST','/sync/receipts',member,{request_ids:[personalA,personalB,sharedA,privateA,sharedB]});
  assert.equal(receipt.status,200);
  assert.deepEqual(receipt.body.acknowledged,[]);
  assert.deepEqual((await call('POST','/sync/receipts',a,{request_ids:[personalA,personalB,sharedA,privateA,sharedB]})).body.acknowledged,[personalA,sharedA,privateA]);
  assert.deepEqual((await call('POST','/sync/receipts',b,{request_ids:[personalA,personalB,sharedA,privateA,sharedB]})).body.acknowledged,[personalB,sharedB]);

  // Snapshot is read-only: repeated GET must not mutate entry versions or IDs.
  const repeat=await call('GET','/sync/snapshot',member);
  assert.equal(repeat.status,200);
  assert.deepEqual(repeat.body,snapshot.body);
  // A private entry stays redacted even after an owner changes its amount.
  // The member must see the new version/amount but never the owner's metadata.
  const privateEntryId=(await call('GET','/sync/snapshot',a)).body.shared_entries[0].entries.find(e=>e.amount_cents===4044).id;
  const privateUpdate=id();
  const updated=await call('PATCH',`/households/${householdA}/entries/${privateEntryId}`,a,{
   request_id:privateUpdate,expected_version:1,amount_cents:4555,merchant:'UPDATED PRIVATE SECRET'
  });
  assert.equal(updated.status,200);
  assert.equal(updated.body.version,2);
  // A non-author member cannot modify hidden details, even if they know the ID.
  const deniedPrivateEditRequest=id();
  const deniedPrivateEdit=await call('PATCH',`/households/${householdA}/entries/${privateEntryId}`,member,{
   request_id:deniedPrivateEditRequest,expected_version:2,merchant:'LEAK ATTEMPT'
  });
  assert.equal(deniedPrivateEdit.status,403);
  // An unsuccessful write must not leave a dedup receipt behind.
  assert.deepEqual((await call('POST','/sync/receipts',member,{request_ids:[deniedPrivateEditRequest]})).body.acknowledged,[]);

  const afterUpdate=await call('GET','/sync/snapshot',member);
  assert.equal(afterUpdate.status,200);
  const memberPrivate=afterUpdate.body.shared_entries[0].entries.find(e=>e.id===privateEntryId);
  assert.deepEqual(Object.keys(memberPrivate).sort(),['amount_cents','booked_on','id','version']);
  assert.equal(memberPrivate.amount_cents,4555);
  assert.equal(memberPrivate.version,2);
  assert.doesNotMatch(JSON.stringify(afterUpdate.body),/UPDATED PRIVATE SECRET|HIDDEN CATEGORY|HIDDEN NOTE/);
  const ownerAfterUpdate=await call('GET','/sync/snapshot',a);
  assert.equal(ownerAfterUpdate.body.shared_entries[0].entries.find(e=>e.id===privateEntryId).merchant,'UPDATED PRIVATE SECRET');
  assert.deepEqual((await call('POST','/sync/receipts',a,{request_ids:[privateUpdate]})).body.acknowledged,[privateUpdate]);
  assert.deepEqual((await call('POST','/sync/receipts',member,{request_ids:[privateUpdate]})).body.acknowledged,[]);

  // A request ID is not a capability token: another account must never see
  // the owner's successful update receipt, even when the ID is known.
  assert.deepEqual((await call('POST','/sync/receipts',outsider,{request_ids:[privateUpdate]})).body.acknowledged,[]);
  assert.deepEqual((await call('POST','/sync/receipts',b,{request_ids:[privateUpdate]})).body.acknowledged,[]);
  const deniedOtherHousehold=await call('PATCH',`/households/${householdA}/entries/${privateEntryId}`,b,{
   request_id:id(),expected_version:2,amount_cents:9999
  });
  assert.equal(deniedOtherHousehold.status,403);
  const deniedOtherDelete=await call('POST',`/households/${householdA}/entries/${privateEntryId}/delete`,b,{
   request_id:id(),expected_version:2
  });
  assert.equal(deniedOtherDelete.status,403);
  const afterCrossAccountAttempts=await call('GET','/sync/snapshot',a);
  assert.equal(afterCrossAccountAttempts.body.shared_entries[0].entries.find(e=>e.id===privateEntryId).amount_cents,4555);
  assert.equal(afterCrossAccountAttempts.body.shared_entries[0].entries.find(e=>e.id===privateEntryId).version,2);

  const memberId=(await call('GET','/me',member)).body.id;
  assert.equal((await call('DELETE',`/households/${householdA}/members/${memberId}`,a)).status,200);
  const revoked=await call('GET','/sync/snapshot',member);
  assert.equal(revoked.status,200);
  assert.deepEqual(revoked.body.households,[]);
  assert.deepEqual(revoked.body.shared_entries,[]);
  assert.deepEqual(revoked.body.personal_entries,[]);
  assert.equal((await call('GET',`/households/${householdA}/entries`,member)).status,403);
  // Revoked members must not regain access through stale local IDs or cached versions.
  const revokedEdit=await call('PATCH',`/households/${householdA}/entries/${privateEntryId}`,member,{
   request_id:id(),expected_version:2,amount_cents:9999
  });
  assert.equal(revokedEdit.status,403);
  const revokedSnapshotAgain=await call('GET','/sync/snapshot',member);
  assert.equal(revokedSnapshotAgain.status,200);
  assert.deepEqual(revokedSnapshotAgain.body.shared_entries,[]);
  const finalOwnerSnapshot=await call('GET','/sync/snapshot',a);
  assert.equal(finalOwnerSnapshot.body.shared_entries[0].entries.find(e=>e.id===privateEntryId).amount_cents,4555);

 }finally{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
