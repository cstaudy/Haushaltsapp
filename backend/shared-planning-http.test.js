'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
let port,child,base;
const dbPath=path.join(os.tmpdir(),'haushaltsapp-shared-planning-http-'+process.pid+'.sqlite');
async function api(route,options={}){const response=await fetch(base+route,{...options,headers:{'content-type':'application/json',...(options.headers||{})}});const data=await response.json();return {status:response.status,data}}
async function freePort(){const probe=net.createServer();await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)});const address=probe.address();const value=typeof address==='object'&&address?address.port:null;await new Promise((resolve,reject)=>probe.close(error=>error?reject(error):resolve()));return value}
async function wait(){for(let i=0;i<200;i++){try{if((await fetch(base+'/health')).ok)return}catch{}await new Promise(resolve=>setTimeout(resolve,50))}throw Error('server start timeout')}
before(async()=>{try{fs.rmSync(dbPath,{force:true})}catch{};port=await freePort();child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),DB_PATH:dbPath,SHARED_FINANCE_EXPERIMENTAL:'1',DEV_HOST:'127.0.0.1'},stdio:'ignore'});base='http://127.0.0.1:'+port;await wait()});
after(()=>{child?.kill();try{fs.rmSync(dbPath,{force:true});fs.rmSync(dbPath+'-shm',{force:true});fs.rmSync(dbPath+'-wal',{force:true})}catch{}});
test('HTTP shared planning synchronizes contributions and rejects stale versions',async()=>{
 const owner=await api('/auth/register',{method:'POST',body:JSON.stringify({email:'plan-owner@example.test',password:'long-plan-password-123'})});
 const member=await api('/auth/register',{method:'POST',body:JSON.stringify({email:'plan-member@example.test',password:'long-plan-password-456'})});
 const ownerLogin=await api('/auth/login',{method:'POST',body:JSON.stringify({email:'plan-owner@example.test',password:'long-plan-password-123'})});
 const memberLogin=await api('/auth/login',{method:'POST',body:JSON.stringify({email:'plan-member@example.test',password:'long-plan-password-456'})});
 const authOwner={Authorization:'Bearer '+ownerLogin.data.token},authMember={Authorization:'Bearer '+memberLogin.data.token};
 const household=await api('/households',{method:'POST',headers:authOwner,body:JSON.stringify({name:'Plan Testhaushalt'})});
 const invite=await api(`/households/${household.data.id}/invitations`,{method:'POST',headers:authOwner,body:JSON.stringify({method:'code'})});
 assert.equal((await api('/invitations/accept',{method:'POST',headers:authMember,body:JSON.stringify({token:invite.data.development_token})})).status,200);
 const endpoint=`/households/${household.data.id}/joint-plan`;
 const initial=await api(endpoint,{headers:authOwner});assert.equal(initial.status,200);assert.equal(initial.data.version,1);assert.equal(initial.data.contributions.length,2);
 const saved=await api(endpoint,{method:'PUT',headers:authOwner,body:JSON.stringify({request_id:'http_plan_request_123456',expected_version:1,contribution_cents:100000,budgets:[{category:'Miete',amount_cents:80000}]})});
 assert.equal(saved.status,200);assert.equal(saved.data.version,2);
 const memberView=await api(endpoint,{headers:authMember});assert.equal(memberView.data.contributions.find(row=>row.user_id===owner.data.id).amount_cents,100000);assert.deepEqual(memberView.data.budgets,[{category:'Miete',amount_cents:80000}]);
 const stale=await api(endpoint,{method:'PUT',headers:authMember,body:JSON.stringify({request_id:'http_plan_request_223456',expected_version:1,contribution_cents:25000,budgets:memberView.data.budgets})});assert.equal(stale.status,409);
 const memberSave=await api(endpoint,{method:'PUT',headers:authMember,body:JSON.stringify({request_id:'http_plan_request_323456',expected_version:2,contribution_cents:25000,budgets:memberView.data.budgets})});assert.equal(memberSave.status,200);assert.equal(memberSave.data.version,3);
});
