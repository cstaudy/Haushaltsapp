'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');

const server=path.join(__dirname,'server.js');
function boot(env){
 const dbDir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalt-config-'));
 try{
  const result=spawnSync(process.execPath,['-e',`require(${JSON.stringify(server)});process.stdout.write('START_OK')`],{
   env:{...process.env,DB_PATH:path.join(dbDir,'db.sqlite'),...env},
   encoding:'utf8',timeout:10000
  });
  return result;
 }finally{fs.rmSync(dbDir,{recursive:true,force:true})}
}
const emails='owner@example.test,partner@example.test';
const codes='owner-secret-12345678901234567890,partner-secret-12345678901234567890';
test('closed pilot refuses missing setup codes',()=>{
 const r=boot({PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:''});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_SETUP_CODES/);
});
test('closed pilot refuses identical setup codes',()=>{
 const same='a'.repeat(32);
 const r=boot({PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:same+','+same});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_SETUP_CODES/);
});
test('network exposure refuses absent TLS proxy acknowledgement',()=>{
 const r=boot({DEV_HOST:'0.0.0.0',PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:codes,PILOT_BEHIND_HTTPS_PROXY:'0'});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_BEHIND_HTTPS_PROXY/);
});
test('network exposure refuses missing email allowlist',()=>{
 const r=boot({DEV_HOST:'0.0.0.0',PILOT_ALLOWED_EMAILS:'',PILOT_SETUP_CODES:codes,PILOT_BEHIND_HTTPS_PROXY:'1'});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_ALLOWED_EMAILS/);
});

test('remote pilot refuses unconfirmed durable storage',()=>{
 const r=boot({DEV_HOST:'0.0.0.0',PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:codes,PILOT_BEHIND_HTTPS_PROXY:'1',PILOT_WEB_ORIGIN:'https://example.test',PILOT_DURABLE_STORAGE_CONFIRMED:'0'});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_DURABLE_STORAGE_CONFIRMED/);
});
test('remote pilot refuses missing exact browser origin',()=>{
 const r=boot({DEV_HOST:'0.0.0.0',PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:codes,PILOT_BEHIND_HTTPS_PROXY:'1',PILOT_DURABLE_STORAGE_CONFIRMED:'1',PILOT_WEB_ORIGIN:''});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/PILOT_WEB_ORIGIN/);
});
test('remote pilot accepts explicit durable storage and HTTPS origin configuration',()=>{
 const r=boot({DEV_HOST:'0.0.0.0',PILOT_ALLOWED_EMAILS:emails,PILOT_SETUP_CODES:codes,PILOT_BEHIND_HTTPS_PROXY:'1',PILOT_DURABLE_STORAGE_CONFIRMED:'1',PILOT_WEB_ORIGIN:'https://example.test'});
 assert.equal(r.status,0,r.stderr);
 assert.match(r.stdout,/START_OK/);
});
