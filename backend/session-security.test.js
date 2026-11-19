'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-session-')),'session.sqlite');
const {server}=require('./server');

test('session revocation and password change invalidate every device',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(method,endpoint,payload,token)=>{
  const response=await fetch(base+endpoint,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(payload?{body:JSON.stringify(payload)}:{})});
  return {status:response.status,data:await response.json()};
 };
 try{
  const email='session-test@example.test',old='very-secure-password-123',next='another-secure-password-456';
  assert.equal((await call('POST','/auth/register',{email,password:old})).status,201);
  const login=async(password)=>call('POST','/auth/login',{email,password});
  const a=(await login(old)).data.token,b=(await login(old)).data.token;
  assert.equal((await call('GET','/me',null,a)).status,200);
  assert.equal((await call('GET','/me',null,b)).status,200);
  assert.equal((await call('POST','/auth/change-password',{current_password:'wrong',new_password:next},a)).status,403);
  assert.equal((await call('GET','/me',null,b)).status,200);
  assert.equal((await call('POST','/auth/change-password',{current_password:old,new_password:'short'},a)).status,400);
  assert.equal((await call('POST','/auth/change-password',{current_password:old,new_password:next},a)).status,200);
  assert.equal((await call('GET','/me',null,a)).status,401);
  assert.equal((await call('GET','/me',null,b)).status,401);
  assert.equal((await login(old)).status,401);
  const c=(await login(next)).data.token,d=(await login(next)).data.token;
  const revoked=await call('POST','/auth/logout-all',{},c);
  assert.equal(revoked.status,200);
  assert.equal(revoked.data.revoked_sessions,2);
  assert.equal((await call('GET','/me',null,c)).status,401);
  assert.equal((await call('GET','/me',null,d)).status,401);
  assert.equal((await call('POST','/auth/logout-all',{},d)).status,401);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
