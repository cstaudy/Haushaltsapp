'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
process.env.DB_PATH=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-cors-')),'cors.sqlite');
process.env.PILOT_ALLOWED_EMAILS='owner@example.test,partner@example.test';
process.env.PILOT_SETUP_CODES='owner-secret-12345678901234567890,partner-secret-12345678901234567890';
process.env.PILOT_WEB_ORIGIN='https://demo.example.test';
const {server}=require('./server');
test('browser pilot: allow only configured origin and approved preflight headers',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const ok=await fetch(base+'/health',{headers:{Origin:'https://demo.example.test'}});
  assert.equal(ok.status,200);
  assert.equal(ok.headers.get('access-control-allow-origin'),'https://demo.example.test');
  assert.equal(ok.headers.get('cache-control'),'no-store');
  const blocked=await fetch(base+'/health',{headers:{Origin:'https://evil.example.test'}});
  assert.equal(blocked.status,403);
  assert.equal(blocked.headers.get('access-control-allow-origin'),null);
  const preflight=await fetch(base+'/auth/login',{method:'OPTIONS',headers:{Origin:'https://demo.example.test','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization, content-type'}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),'https://demo.example.test');
  const badHeader=await fetch(base+'/auth/login',{method:'OPTIONS',headers:{Origin:'https://demo.example.test','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'x-dangerous'}});
  assert.equal(badHeader.status,403);
  const badMethod=await fetch(base+'/auth/login',{method:'OPTIONS',headers:{Origin:'https://demo.example.test','Access-Control-Request-Method':'PUT'}});
  assert.equal(badMethod.status,405);
  const badOrigin=await fetch(base+'/auth/login',{method:'OPTIONS',headers:{Origin:'https://evil.example.test','Access-Control-Request-Method':'POST'}});
  assert.equal(badOrigin.status,403);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
