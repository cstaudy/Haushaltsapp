'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-ack-')),'db.sqlite');
const {server}=require('./server');
test('snapshot and entry lists expose only creation request IDs after updates',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(method,p,token,body)=>{
  const res=await fetch(base+p,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:res.status,data:await res.json()};
 };
 try{
  const email='ack@example.test',password='long-test-password-123';
  assert.equal((await call('POST','/auth/register',null,{email,password})).status,201);
  const token=(await call('POST','/auth/login',null,{email,password})).data.token;
  const hid=(await call('POST','/households',token,{name:'Acknowledgement'})).data.id;
  for(const [url,collection] of [['/personal-entries','personal_entries'],[`/households/${hid}/entries`,'shared_entries']]){
   const createdKey=crypto.randomUUID(),updatedKey=crypto.randomUUID();
   const created=await call('POST',url,token,{request_id:createdKey,amount_cents:1000,booked_on:'2026-11-19',...(collection==='shared_entries'?{visibility:'shared'}:{})});
   assert.equal(created.status,201);
   const id=created.data.id;
   assert.equal((await call('PATCH',url+'/'+id,token,{request_id:updatedKey,expected_version:1,amount_cents:2000})).status,200);
   const listed=await call('GET',url,token);
   assert.equal(listed.data.length,1,'update must not duplicate rows');
   assert.equal(listed.data[0].request_id,createdKey,'update key must not masquerade as creation');
   const snapshot=(await call('GET','/sync/snapshot',token)).data;
   const entries=collection==='personal_entries'?snapshot.personal_entries:snapshot.shared_entries.find(g=>g.household_id===hid).entries;
   assert.equal(entries.length,1);
   assert.equal(entries[0].request_id,createdKey);
   assert.notEqual(entries[0].request_id,updatedKey);
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
});
