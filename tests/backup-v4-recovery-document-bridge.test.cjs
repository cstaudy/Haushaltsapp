'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create:recovery}=require('../public-demo/backup-v4-staged-recovery.js');
const {create:bridge}=require('../public-demo/backup-v4-document-bridge.js');
const documentsCodec=require('../public-demo/backup-v4-documents.js');
const docBridge=bridge({documentsCodec});
function fixture(){
 const old={id:'doc_1',name:'alt.csv',size:3,month:'2026-10',createdAt:'2026-10-01T00:00:00.000Z',file:new Blob(['old'],{type:'text/csv'})};
 const newer={...old,name:'neu.csv',month:'2026-11',file:new Blob(['new'],{type:'text/csv'})};
 const state={photos:[],documents:[old],household:{data:'old'}};
 let pending=null,staged=null,fail=null;
 const clone=v=>structuredClone(v);
 const adapters=Object.fromEntries(Object.keys(state).map(k=>[k,{snapshot:async()=>clone(state[k]),replace:async v=>{if(fail===k)throw Error('write failed');state[k]=clone(v)}}]));
 const staging={stage:async(id,g)=>{staged=clone(g)},load:async()=>{if(fail==='corrupt')throw Error('tampered');return clone(staged)},discard:async()=>{staged=null},clear:async()=>{staged=null}};
 const journal={read:async()=>clone(pending),save:async r=>{pending=clone(r)},transition:async()=>{pending.status='cleanup'},clear:async()=>{pending=null}};
 const api=recovery({staging,journal,adapters,lock:fn=>fn(),documentBridge:docBridge});
 return {api,state,staging,journal,old,newer,fail:v=>fail=v,get pending(){return pending},get staged(){return staged}};
}
test('native documents roundtrip through recovery bridge',async()=>{
 const f=fixture();
 await f.api.restore({id:'r1',payload:null,inspect:async()=>({photos:[],documents:[f.newer],household:{data:'new'}})});
 assert.equal(f.state.documents[0].name,'neu.csv');assert.equal(f.state.documents[0].month,'2026-11');
});
test('failed household write restores native document metadata and bytes',async()=>{
 const f=fixture();f.fail('household');
 await assert.rejects(f.api.restore({id:'r1',inspect:async()=>({photos:[],documents:[f.newer],household:{data:'new'}})}),/Rücksetzung unvollständig/);
 assert.equal(f.state.documents[0].name,'alt.csv');
 assert.equal(await f.state.documents[0].file.text(),'old');
 assert.equal(f.pending.status,'pending');
});
test('corrupt staged metadata blocks recovery before document overwrite',async()=>{
 const f=fixture();f.fail('household');
 await assert.rejects(f.api.restore({id:'r1',inspect:async()=>({photos:[],documents:[f.newer],household:{data:'new'}})}));
 f.fail('corrupt');
 await assert.rejects(f.api.recover(),/tampered/);
 assert.equal(f.pending.status,'pending');
});
