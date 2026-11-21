import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Exercise the REAL pendingSync implementation with isolated, in-memory SQLite
// and SecureStore adapters. No device data, external network or Expo runtime.
const source=readFileSync(new URL('../src/pendingSync.js',import.meta.url),'utf8');
const accessGateSource=readFileSync(new URL('../src/phase2ReplayAccessGate.mjs',import.meta.url),'utf8');
const authorizePendingReplay=vm.runInNewContext(accessGateSource.replace(/^export /gm,'')+'\n;authorizePendingReplay');
const imports=source.replace(/^import .*;\s*$/gm,'');
const exported=[...imports.matchAll(/^export (?:async )?function (\w+)/gm)].map(m=>m[1]);
const code=imports.replace(/^export /gm,'')+'\n;globalThis.__api={'+exported.join(',')+'};';
function fixture({rows=new Map(),secrets=new Map(),conflicts=new Map(),cleanup=new Map()}={}){
 let snapshot={snapshot_version:1,households:[{id:'A'}],shared_entries:[{household_id:'A',entries:[]}],personal_entries:[]};
 let writes=0,failPost=null,failDeleteAt=null,deleteAttempts=0,failSecretDeleteKey=null,failSecretSetKey=null,failInsertId=null,failCleanupMarkerDelete=false,failConflictDelete=false,heldSecretKey=null,releaseHeldSecret=null,heldSecretStarted=null;
 const SQLite={openDatabaseAsync:async()=>({
  execAsync:async()=>{},
  withTransactionAsync:async fn=>{const beforeRows=new Map(rows),beforeConflicts=new Map(conflicts),beforeCleanup=new Map(cleanup);try{return await fn()}catch(error){rows.clear();for(const [k,v] of beforeRows)rows.set(k,v);conflicts.clear();for(const [k,v] of beforeConflicts)conflicts.set(k,v);cleanup.clear();for(const [k,v] of beforeCleanup)cleanup.set(k,v);throw error}},
  getFirstAsync:async(sql,...params)=>{
   if(sql.includes('COUNT(*)'))return {total:[...rows.values()].filter(x=>x.owner===params[0]).length};
   if(sql.includes('SELECT owner FROM pending_secure_cleanup WHERE request_id=?'))return cleanup.get(params[0])||null;
   if(sql.includes('FROM pending WHERE id=? AND owner=?'))return rows.get(params[0])?.owner===params[1]?rows.get(params[0]):null;
   if(sql.includes('FROM pending WHERE id=?'))return rows.get(params[0])||null;
   return null;
  },
  getAllAsync:async(sql,...params)=>{
   if(sql.includes('FROM pending_conflicts'))return [...conflicts.values()].filter(x=>x.owner===params[0]);
   if(sql.includes('FROM pending_secure_cleanup'))return [...cleanup.values()].filter(x=>x.owner===params[0]);
   if(sql.includes('FROM pending WHERE owner=?'))return [...rows.values()].filter(x=>x.owner===params[0]).sort((a,b)=>a.created_at.localeCompare(b.created_at));
   throw Error('Unexpected query: '+sql);
  },
  runAsync:async(sql,...params)=>{
   if(sql.startsWith('INSERT INTO pending(')){
    const [id,owner,kind,household_id,payload,created_at]=params;
    if(id===failInsertId)throw new Error('simulated SQLite insert failure');
    rows.set(id,{id,owner,kind,household_id,payload,created_at});return {changes:1};
   }
   if(sql.startsWith('DELETE FROM pending WHERE owner=?')){
    deleteAttempts++;
    if(deleteAttempts===failDeleteAt)throw new Error('simulated SQLite delete failure');
    const [owner,id]=params,old=rows.get(id);if(old?.owner===owner){rows.delete(id);return {changes:1}}return {changes:0};
   }
   if(sql.startsWith('DELETE FROM pending_conflicts')){if(failConflictDelete)throw new Error('simulated conflict marker deletion failure');const [owner,request_id]=params;const item=conflicts.get(request_id);if(item?.owner===owner){conflicts.delete(request_id);return {changes:1}}return {changes:0}}
   if(sql.startsWith('INSERT OR IGNORE INTO pending_secure_cleanup')){const [request_id,owner]=params;if(!cleanup.has(request_id))cleanup.set(request_id,{request_id,owner});return {changes:1}}
   if(sql.startsWith('DELETE FROM pending_secure_cleanup')){if(failCleanupMarkerDelete)throw new Error('simulated cleanup receipt deletion failure');const [owner,request_id]=params;const item=cleanup.get(request_id);if(item?.owner===owner){cleanup.delete(request_id);return {changes:1}}return {changes:0}}
   if(sql.startsWith('INSERT OR IGNORE INTO pending_conflicts')){const [request_id,owner,kind]=params;conflicts.set(request_id,{request_id,owner,kind});return {changes:1}}
   throw Error('Unexpected write: '+sql);
  }
 })};
 const SecureStore={
  getItemAsync:async k=>secrets.get(k)??null,
  setItemAsync:async(k,v)=>{if(k===failSecretSetKey)throw new Error('simulated SecureStore write failure');if(k===heldSecretKey){heldSecretStarted?.();await new Promise(resolve=>{releaseHeldSecret=resolve})}secrets.set(k,v)},
  deleteItemAsync:async k=>{if(k===failSecretDeleteKey)throw new Error('simulated SecureStore deletion failure');secrets.delete(k)}
 };
 const sandbox={SQLite,SecureStore,console,Map,Set,Promise,Date,JSON,Error,Object,Array,Number,String,RegExp,
  planPendingConflicts:()=>({}),authorizePendingReplay,
  assertSafeManualRebase:()=>{},dependentMutationIds:()=>[],blockReplayAtConflict:()=>false,assertSameRebasedChange:()=>{}
 };
 vm.runInNewContext(code,sandbox,{filename:'pendingSync.js'});
 const api={getSyncReceipts:async()=>({acknowledged:[]}),getSyncSnapshot:async()=>snapshot,
  addHouseholdEntry:async()=>{writes++;if(failPost)throw failPost},
  addPersonalEntry:async()=>{writes++;if(failPost)throw failPost}};
 return {queue:sandbox.__api,rows,secrets,cleanup,conflicts,api,setSnapshot:v=>{snapshot=v},setFailure:v=>{failPost=v},setDeleteFailureAt:v=>{failDeleteAt=v},setInsertFailureId:v=>{failInsertId=v},setCleanupMarkerDeleteFailure:v=>{failCleanupMarkerDelete=v},setConflictDeleteFailure:v=>{failConflictDelete=v},setSecretDeleteFailureKey:v=>{failSecretDeleteKey=v},setSecretSetFailureKey:v=>{failSecretSetKey=v},holdSecretWrite:k=>{heldSecretKey=k;return new Promise(resolve=>{heldSecretStarted=resolve})},releaseSecretWrite:()=>{heldSecretKey=null;releaseHeldSecret?.()},writes:()=>writes,restart:()=>fixture({rows,secrets,conflicts,cleanup})};
}
const owner='user-synthetic',id='offline_request_1234567890';
const payload={request_id:id,amount_cents:1234,booked_on:'2026-11-21',visibility:'shared'};
test('revoked membership retains SQLite row and SecureStore payload, including restart-style retry',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 const original=f.secrets.get('pending_'+id);
 f.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 for(let n=0;n<2;n++){
  const result=await f.queue.syncPending(owner,f.api);
  assert.equal(result.error.status,403);assert.equal(result.sent,0);
  assert.equal(await f.queue.countPending(owner),1);
  assert.equal(f.secrets.get('pending_'+id),original);
 }
 assert.equal(f.writes(),0);
});
test('server 403 during upload preserves original request and does not auto-delete',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 f.setFailure({status:403,message:'Access revoked during upload'});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.status,403);assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.writes(),1);
});
test('lost connection during preflight preserves payload and sends no writes',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 f.api.getSyncSnapshot=async()=>{throw new Error('offline')};
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.writes(),0);
});

test('temporary disconnect then confirmed retry removes one request exactly once',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 f.api.getSyncSnapshot=async()=>{throw new Error('offline')};
 const offline=await f.queue.syncPending(owner,f.api);
 assert.equal(offline.sent,0);assert.equal(await f.queue.countPending(owner),1);
 f.api.getSyncSnapshot=async()=>({snapshot_version:1,households:[{id:'A'}],shared_entries:[{household_id:'A',entries:[]}],personal_entries:[]});
 const resumed=await f.queue.syncPending(owner,f.api);
 assert.equal(resumed.sent,1);assert.equal(await f.queue.countPending(owner),0);
 assert.equal(f.secrets.has('pending_'+id),false);
 assert.equal(f.writes(),1);
 const repeat=await f.queue.syncPending(owner,f.api);
 assert.equal(repeat.sent,0);assert.equal(f.writes(),1);
});

test('server commit followed by lost response is recovered by receipt without duplicate POST',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 const committed=new Set();
 let calls=0;
 f.api.addHouseholdEntry=async (_householdId,p)=>{
  calls++;committed.add(p.request_id);
  throw new Error('Connection closed after server commit');
 };
 f.api.getSyncReceipts=async ids=>({acknowledged:ids.filter(id=>committed.has(id))});
 const first=await f.queue.syncPending(owner,f.api);
 assert.equal(first.sent,0);
 assert.equal(first.error.request_id,id);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 const second=await f.queue.syncPending(owner,f.api);
 assert.equal(second.sent,0,'receipt recovery is not a new upload');
 assert.equal(second.error,null);
 assert.equal(await f.queue.countPending(owner),0);
 assert.equal(f.secrets.has('pending_'+id),false);
 assert.equal(calls,1,'same request must not be posted again');
});
test('receipt outage preserves ambiguous committed request and blocks replay',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 let calls=0;
 f.api.getSyncReceipts=async()=>{throw new Error('receipt service offline')};
 f.api.addHouseholdEntry=async()=>{calls++};
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(calls,0);
});
test('unrequested receipt ID cannot delete queued payload',async()=>{
 const f=fixture();await f.queue.enqueuePending(owner,'household','A',payload);
 f.api.getSyncReceipts=async()=>({acknowledged:['foreign_receipt_1234567890']});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.writes(),0);
});

test('restart recovers SecureStore staging after crash before SQLite insertion, then receipt removes it once',async()=>{
 const f=fixture();
 // Persisted by enqueuePending before SQLite insertion; simulates process death at that boundary.
 f.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({
  owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'
 }));
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 let postCount=0;
 f.api.getSyncReceipts=async ids=>({acknowledged:ids.filter(key=>key===id)});
 f.api.addHouseholdEntry=async()=>{postCount++};
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.sent,0);
 assert.equal(result.error,null);
 assert.equal(await f.queue.countPending(owner),0);
 assert.equal(f.secrets.has('pending_'+id),false);
 assert.equal(f.secrets.has('pending_staging_'+encodeURIComponent(owner)),false);
 assert.equal(postCount,0,'already committed staged request must never be uploaded again');
});
test('staged request with missing protected payload fails closed and preserves recovery marker',async()=>{
 const f=fixture();
 const marker='pending_staging_'+encodeURIComponent(owner);
 f.secrets.set(marker,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'}));
 let postCount=0;
 f.api.addHouseholdEntry=async()=>{postCount++};
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(f.secrets.has(marker),true);
 assert.equal(await f.queue.countPending(owner),0);
 assert.equal(postCount,0);
});

test('restart after SQLite insertion but before staging-marker cleanup is idempotent',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 const marker='pending_staging_'+encodeURIComponent(owner);
 f.secrets.set(marker,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'}));
 const original=f.secrets.get('pending_'+id);
 f.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.status,403);
 assert.equal(await f.queue.countPending(owner),1,'existing SQLite row must not be duplicated');
 assert.equal(f.secrets.has(marker),false,'consistent staging marker may be cleared');
 assert.equal(f.secrets.get('pending_'+id),original);
 assert.equal(f.writes(),0);
});
test('conflicting staging metadata fails closed without changing existing queued payload',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 const marker='pending_staging_'+encodeURIComponent(owner);
 const original=f.secrets.get('pending_'+id);
 f.secrets.set(marker,JSON.stringify({owner,id,kind:'personal',householdId:null,createdAt:'2026-11-21T17:00:00.000Z'}));
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.get('pending_'+id),original);
 assert.equal(f.secrets.has(marker),true);
 assert.equal(f.writes(),0);
});

test('fresh module instance after process death recovers staged request using persistent mock stores',async()=>{
 const before=fixture();
 const marker='pending_staging_'+encodeURIComponent(owner);
 before.secrets.set(marker,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'}));
 before.secrets.set('pending_'+id,JSON.stringify(payload));
 // Restart creates a NEW module VM, with only SQLite and SecureStore data retained.
 const after=before.restart();
 assert.notEqual(after.queue,before.queue);
 let postCount=0;
 after.api.getSyncReceipts=async keys=>({acknowledged:keys.filter(key=>key===id)});
 after.api.addHouseholdEntry=async()=>{postCount++};
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error,null);
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(after.secrets.has(marker),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(postCount,0);
});
test('fresh module instance retains committed-but-unacknowledged request without duplicate upload',async()=>{
 const before=fixture();
 await before.queue.enqueuePending(owner,'household','A',payload);
 const committed=new Set([id]);
 const after=before.restart();
 assert.notEqual(after.queue,before.queue);
 let postCount=0;
 after.api.getSyncReceipts=async keys=>({acknowledged:keys.filter(key=>committed.has(key))});
 after.api.addHouseholdEntry=async()=>{postCount++};
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error,null);
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(postCount,0);
});

test('existing SQLite row without SecureStore payload retains staging marker after restart',async()=>{
 const before=fixture();
 await before.queue.enqueuePending(owner,'household','A',payload);
 const marker='pending_staging_'+encodeURIComponent(owner);
 before.secrets.set(marker,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'}));
 before.secrets.delete('pending_'+id);
 const after=before.restart();
 let posts=0;
 after.api.addHouseholdEntry=async()=>{posts++};
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await after.queue.countPending(owner),1);
 assert.equal(after.secrets.has(marker),true,'recovery marker must survive missing protected payload');
 assert.equal(posts,0);
});
test('existing SQLite row with wrong SecureStore request ID retains staging marker',async()=>{
 const before=fixture();
 await before.queue.enqueuePending(owner,'household','A',payload);
 const marker='pending_staging_'+encodeURIComponent(owner);
 before.secrets.set(marker,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T17:00:00.000Z'}));
 before.secrets.set('pending_'+id,JSON.stringify({...payload,request_id:'other_request_1234567890'}));
 const after=before.restart();
 let posts=0;
 after.api.addHouseholdEntry=async()=>{posts++};
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await after.queue.countPending(owner),1);
 assert.equal(after.secrets.has(marker),true);
 assert.equal(posts,0);
});

test('real access gate rejects incomplete household snapshot without sending queued writes',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 f.setSnapshot({snapshot_version:1,households:[{id:'A'}],shared_entries:[],personal_entries:[]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.writes(),0);
});
test('real access gate rejects duplicate household membership records before replay',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 f.setSnapshot({snapshot_version:1,households:[{id:'A'},{id:'A'}],shared_entries:[{household_id:'A',entries:[]}],personal_entries:[]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.writes(),0);
});

test('receipt reconciliation is owner-scoped across module restart',async()=>{
 const before=fixture();
 const otherOwner='other-user-synthetic';
 const otherId='other_offline_request_1234567890';
 await before.queue.enqueuePending(owner,'household','A',payload);
 await before.queue.enqueuePending(otherOwner,'household','A',{...payload,request_id:otherId});
 const after=before.restart();
 const requested=[];
 after.api.getSyncReceipts=async ids=>{
  requested.push([...ids]);
  return {acknowledged:ids.filter(key=>key===id)};
 };
 let posts=0;
 after.api.addHouseholdEntry=async()=>{posts++};
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error,null);
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(await after.queue.countPending(otherOwner),1);
 assert.equal(after.secrets.has('pending_'+otherId),true);
 assert.equal(posts,0);
 assert.equal(requested.length,1);
 assert.deepEqual(Array.from(requested[0]),[id],'only active owner request IDs may be queried');
});
test('receipt returned for another account fails closed and retains both owners',async()=>{
 const f=fixture();
 const otherOwner='other-user-synthetic';
 const otherId='other_offline_request_1234567890';
 await f.queue.enqueuePending(owner,'household','A',payload);
 await f.queue.enqueuePending(otherOwner,'household','A',{...payload,request_id:otherId});
 f.api.getSyncReceipts=async()=>({acknowledged:[otherId]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(await f.queue.countPending(otherOwner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.secrets.has('pending_'+otherId),true);
 assert.equal(f.writes(),0);
});

test('malformed second receipt batch cannot partially delete first 100 queued requests',async()=>{
 const f=fixture();
 const ids=Array.from({length:101},(_,i)=>'receipt_batch_request_'+String(i).padStart(4,'0'));
 for(const key of ids)await f.queue.enqueuePending(owner,'household','A',{...payload,request_id:key});
 let calls=0;
 f.api.getSyncReceipts=async keys=>{
  calls++;
  return calls===1?{acknowledged:[...keys]}:{acknowledged:['foreign_receipt_1234567890']};
 };
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(calls,2);
 assert.equal(result.error.kind,'receipts');
 assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),101,'all 101 rows must survive an invalid later batch');
 for(const key of ids)assert.equal(f.secrets.has('pending_'+key),true);
 assert.equal(f.writes(),0);
});
test('receipt outage in second batch retains all 101 queued requests',async()=>{
 const f=fixture();
 const ids=Array.from({length:101},(_,i)=>'receipt_batch_request_'+String(i).padStart(4,'0'));
 for(const key of ids)await f.queue.enqueuePending(owner,'household','A',{...payload,request_id:key});
 let calls=0;
 f.api.getSyncReceipts=async keys=>{
  calls++;
  if(calls===2)throw new Error('receipt endpoint offline');
  return {acknowledged:[...keys]};
 };
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(calls,2);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await f.queue.countPending(owner),101);
 assert.equal(f.writes(),0);
});
test('valid receipt batches acknowledge all 101 requests without any POST',async()=>{
 const f=fixture();
 const ids=Array.from({length:101},(_,i)=>'receipt_batch_request_'+String(i).padStart(4,'0'));
 for(const key of ids)await f.queue.enqueuePending(owner,'household','A',{...payload,request_id:key});
 let calls=0;
 f.api.getSyncReceipts=async keys=>{calls++;return {acknowledged:[...keys]}};
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(calls,2);
 assert.equal(result.error,null);
 assert.equal(result.sent,0);
 assert.equal(await f.queue.countPending(owner),0);
 for(const key of ids)assert.equal(f.secrets.has('pending_'+key),false);
 assert.equal(f.writes(),0);
});

test('SQLite deletion failure midway through confirmed receipts recovers after module restart without POST',async()=>{
 const before=fixture();
 const ids=['receipt_crash_request_0001','receipt_crash_request_0002','receipt_crash_request_0003'];
 for(const key of ids)await before.queue.enqueuePending(owner,'household','A',{...payload,request_id:key});
 before.setDeleteFailureAt(2);
 before.api.getSyncReceipts=async keys=>({acknowledged:[...keys]});
 const interrupted=await before.queue.syncPending(owner,before.api);
 assert.equal(interrupted.error.kind,'receipts');
 assert.equal(await before.queue.countPending(owner),2);
 assert.equal(before.secrets.has('pending_'+ids[0]),false);
 for(const key of ids.slice(1))assert.equal(before.secrets.has('pending_'+key),true);
 const after=before.restart();
 let posts=0;
 after.api.getSyncReceipts=async keys=>({acknowledged:[...keys]});
 after.api.addHouseholdEntry=async()=>{posts++};
 const recovered=await after.queue.syncPending(owner,after.api);
 assert.equal(recovered.error,null);
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(posts,0,'confirmed requests must not be re-uploaded after interrupted deletion');
 for(const key of ids)assert.equal(after.secrets.has('pending_'+key),false);
});

test('failed SecureStore cleanup after confirmed receipt leaves orphan but does not affect other account',async()=>{
 const f=fixture();
 const otherOwner='other-user-synthetic';
 const otherId='other_offline_request_1234567890';
 await f.queue.enqueuePending(owner,'household','A',payload);
 await f.queue.enqueuePending(otherOwner,'household','A',{...payload,request_id:otherId});
 f.setSecretDeleteFailureKey('pending_'+id);
 f.api.getSyncReceipts=async keys=>({acknowledged:keys.filter(key=>key===id)});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts','cleanup failure must be visible rather than silently suppressed');
 assert.equal(await f.queue.countPending(owner),0);
 assert.equal(f.secrets.has('pending_'+id),true,'orphan is retained, not silently deleted');
 assert.equal(await f.queue.countPending(otherOwner),1);
 assert.equal(f.secrets.has('pending_'+otherId),true);
 assert.equal(f.writes(),0);
 const after=f.restart();
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(after.secrets.has('pending_'+id),true,'recovery only runs during authenticated receipt sync');
 assert.equal(await after.queue.countPending(otherOwner),1);
});

test('owner-bound cleanup receipt survives SecureStore failure and is retried after restart',async()=>{
 const before=fixture();
 const otherOwner='other-user-synthetic',otherId='other_offline_request_1234567890';
 await before.queue.enqueuePending(owner,'household','A',payload);
 await before.queue.enqueuePending(otherOwner,'household','A',{...payload,request_id:otherId});
 before.setSecretDeleteFailureKey('pending_'+id);
 before.api.getSyncReceipts=async keys=>({acknowledged:keys.filter(key=>key===id)});
 const first=await before.queue.syncPending(owner,before.api);
 assert.equal(first.error.kind,'receipts');
 assert.equal(before.cleanup.get(id)?.owner,owner);
 assert.equal(before.secrets.has('pending_'+id),true);
 const after=before.restart();
 let posts=0;
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.api.addHouseholdEntry=async()=>{posts++};
 const second=await after.queue.syncPending(owner,after.api);
 assert.equal(second.error,null);
 assert.equal(after.cleanup.has(id),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(await after.queue.countPending(otherOwner),1);
 assert.equal(after.secrets.has('pending_'+otherId),true);
 assert.equal(posts,0);
});
test('cleanup receipt cannot delete protected payload while SQLite row remains',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 f.cleanup.set(id,{request_id:id,owner});
 f.api.getSyncReceipts=async()=>({acknowledged:[]});
 f.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(f.cleanup.has(id),true);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.writes(),0);
});

test('foreign-owned cleanup receipt blocks acknowledgement without deleting active queue row',async()=>{
 const f=fixture();
 await f.queue.enqueuePending(owner,'household','A',payload);
 f.cleanup.set(id,{request_id:id,owner:'other-user-synthetic'});
 f.api.getSyncReceipts=async keys=>({acknowledged:[...keys]});
 const result=await f.queue.syncPending(owner,f.api);
 assert.equal(result.error.kind,'receipts');
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.cleanup.get(id)?.owner,'other-user-synthetic');
 assert.equal(f.writes(),0);
});

test('crash after durable cleanup receipt but before SQLite deletion preserves active request on restart',async()=>{
 const before=fixture();
 await before.queue.enqueuePending(owner,'household','A',payload);
 before.setDeleteFailureAt(1);
 before.api.getSyncReceipts=async keys=>({acknowledged:[...keys]});
 const interrupted=await before.queue.syncPending(owner,before.api);
 assert.equal(interrupted.error.kind,'receipts');
 assert.equal(before.cleanup.get(id)?.owner,owner);
 assert.equal(await before.queue.countPending(owner),1);
 assert.equal(before.secrets.has('pending_'+id),true);
 const after=before.restart();
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const preflight=await after.queue.syncPending(owner,after.api);
 assert.equal(preflight.error.kind,'access_preflight');
 assert.equal(after.cleanup.get(id)?.owner,owner,'cleanup marker must not be consumed while row exists');
 assert.equal(after.secrets.has('pending_'+id),true);
 assert.equal(await after.queue.countPending(owner),1);
 after.api.getSyncReceipts=async keys=>({acknowledged:[...keys]});
 const recovered=await after.queue.syncPending(owner,after.api);
 assert.equal(recovered.error,null);
 assert.equal(after.cleanup.has(id),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(await after.queue.countPending(owner),0);
 assert.equal(after.writes(),0);
});
test('another owner sync cannot sweep orphaned cleanup receipt',async()=>{
 const before=fixture();
 const otherOwner='other-user-synthetic',otherId='other_offline_request_1234567890';
 await before.queue.enqueuePending(owner,'household','A',payload);
 await before.queue.enqueuePending(otherOwner,'household','A',{...payload,request_id:otherId});
 before.setSecretDeleteFailureKey('pending_'+id);
 before.api.getSyncReceipts=async keys=>({acknowledged:keys.filter(key=>key===id)});
 const failed=await before.queue.syncPending(owner,before.api);
 assert.equal(failed.error.kind,'receipts');
 const after=before.restart();
 after.api.getSyncReceipts=async()=>{throw new Error('receipt endpoint offline')};
 const other=await after.queue.syncPending(otherOwner,after.api);
 assert.equal(other.error.kind,'receipts');
 assert.equal(after.cleanup.get(id)?.owner,owner);
 assert.equal(after.secrets.has('pending_'+id),true);
 assert.equal(await after.queue.countPending(otherOwner),1);
 assert.equal(after.writes(),0,'other owner recovery must not upload the orphaned request');
});

test('enqueue cannot reuse request ID reserved by unfinished SecureStore cleanup',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 const orphan=JSON.stringify(payload);
 f.secrets.set('pending_'+id,orphan);
 await assert.rejects(()=>f.queue.enqueuePending(owner,'household','A',{...payload,amount_cents:9999}));
 assert.equal(await f.queue.countPending(owner),0);
 assert.equal(f.secrets.get('pending_'+id),orphan,'orphan must not be overwritten');
 assert.equal(f.cleanup.get(id)?.owner,owner);
});
test('other account cannot reuse request ID reserved by cleanup owner',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 const otherOwner='other-user-synthetic';
 await assert.rejects(()=>f.queue.enqueuePending(otherOwner,'household','A',{...payload,amount_cents:9999}));
 assert.equal(await f.queue.countPending(otherOwner),0);
 assert.equal(f.cleanup.get(id)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+id),false);
});

test('manual rebase retains owner-bound cleanup receipt if old SecureStore payload cannot be deleted',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setSecretDeleteFailureKey('pending_'+oldId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(await f.queue.countPending(owner),1);
 assert.equal(f.rows.has(newId),true);
 assert.equal(f.rows.has(oldId),false);
 assert.equal(f.cleanup.get(oldId)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+oldId),true);
 const after=f.restart();
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(after.cleanup.has(oldId),false);
 assert.equal(after.secrets.has('pending_'+oldId),false);
 assert.equal(await after.queue.countPending(owner),1);
 assert.equal(after.secrets.has('pending_'+newId),true);
});
test('manual rebase rejects foreign cleanup receipt for old request before SQLite swap',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.cleanup.set(oldId,{request_id:oldId,owner:'other-user-synthetic'});
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.rows.has(oldId),true);
 assert.equal(f.secrets.has('pending_'+oldId),true);
 assert.equal(f.cleanup.get(oldId)?.owner,'other-user-synthetic');
});

test('rebase SQLite insert failure rolls back durable cleanup receipt and preserves original request',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setInsertFailureId(newId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.rows.has(oldId),true);
 assert.equal(f.rows.has(newId),false);
 assert.equal(f.cleanup.has(oldId),false,'SQLite transaction must roll back cleanup receipt too');
 assert.equal(f.secrets.has('pending_'+oldId),true);
 assert.equal(await f.queue.countPending(owner),1);
});
test('rebase SQLite delete failure rolls back new row and cleanup receipt',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setDeleteFailureAt(1);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.rows.has(oldId),true);
 assert.equal(f.rows.has(newId),false);
 assert.equal(f.cleanup.has(oldId),false);
 assert.equal(f.secrets.has('pending_'+oldId),true);
});

test('failed rebase leaves durable cleanup for new orphan and restart removes only orphan',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setInsertFailureId(newId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.cleanup.get(newId)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+newId),true);
 assert.equal(f.rows.has(oldId),true);
 const after=f.restart();
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(after.cleanup.has(newId),false);
 assert.equal(after.secrets.has('pending_'+newId),false);
 assert.equal(after.secrets.has('pending_'+oldId),true);
 assert.equal(after.rows.has(oldId),true);
});
test('successful rebase clears new pre-write cleanup reservation atomically',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 await f.queue.replacePending(owner,oldId,'household_update','A',rebased);
 assert.equal(f.cleanup.has(newId),false);
 assert.equal(f.cleanup.has(oldId),false);
 assert.equal(f.rows.has(newId),true);
 assert.equal(f.rows.has(oldId),false);
 assert.equal(f.secrets.has('pending_'+newId),true);
 assert.equal(f.secrets.has('pending_'+oldId),false);
});

test('staged recovery cannot resurrect orphaned payload reserved for secure cleanup',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 const stage={owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T12:00:00.000Z'};
 f.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify(stage));
 assert.equal(await f.queue.recoverStagedPending(owner),false);
 assert.equal(f.rows.has(id),false);
 assert.equal(f.cleanup.get(id)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.secrets.has('pending_staging_'+encodeURIComponent(owner)),false);
});
test('staged recovery rejects cleanup reservation belonging to another account',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner:'other-user-synthetic'});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 f.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T12:00:00.000Z'}));
 await assert.rejects(()=>f.queue.recoverStagedPending(owner));
 assert.equal(f.rows.has(id),false);
 assert.equal(f.cleanup.get(id)?.owner,'other-user-synthetic');
});

test('rebase SecureStore write failure leaves recoverable reservation and original active row',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setSecretSetFailureKey('pending_'+newId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.cleanup.get(newId)?.owner,owner);
 assert.equal(f.rows.has(oldId),true);
 assert.equal(f.rows.has(newId),false);
 assert.equal(f.secrets.has('pending_'+oldId),true);
 const after=f.restart();
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(after.cleanup.has(newId),false);
 assert.equal(after.secrets.has('pending_'+oldId),true);
 assert.equal(after.rows.has(oldId),true);
});
test('rebase cleanup deletion failure after committed swap survives restart',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setSecretDeleteFailureKey('pending_'+oldId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.rows.has(oldId),false);
 assert.equal(f.rows.has(newId),true);
 assert.equal(f.cleanup.get(oldId)?.owner,owner);
 const after=f.restart();
 after.api.getSyncReceipts=async()=>({acknowledged:[]});
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.error.kind,'access_preflight');
 assert.equal(after.cleanup.has(oldId),false);
 assert.equal(after.secrets.has('pending_'+oldId),false);
 assert.equal(after.secrets.has('pending_'+newId),true);
 assert.equal(after.rows.has(newId),true);
});

test('metadata-only rebase inspection detects committed swap despite unrelated unreadable payload',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 await f.queue.enqueuePending(owner,'personal',null,{request_id:'unreadable_request_123456789'});
 f.setSecretDeleteFailureKey('pending_'+oldId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 // Another queue payload becomes unreadable after the SQLite swap committed.
 f.secrets.delete('pending_unreadable_request_123456789');
 await assert.rejects(()=>f.queue.listPending(owner));
 const status=await f.queue.inspectRebaseCommit(owner,oldId,newId);
 assert.equal(status.committed,true);
 assert.equal(status.oldPresent,false);
 assert.equal(status.newPresent,true);
});
test('metadata-only rebase inspection never treats a foreign account row as committed',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 await f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:newId});
 const status=await f.queue.inspectRebaseCommit(owner,oldId,newId);
 assert.equal(status.committed,false);
 assert.equal(status.newPresent,false);
});

test('simultaneous cross-account enqueue cannot overwrite global SecureStore request ID',async()=>{
 const f=fixture();
 const same='concurrent_request_123456789';
 const started=f.holdSecretWrite('pending_'+same);
 const first=f.queue.enqueuePending(owner,'personal',null,{request_id:same,amount_cents:111});
 await started;
 await assert.rejects(()=>f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:same,amount_cents:222}));
 f.releaseSecretWrite();
 await first;
 assert.equal(f.rows.get(same)?.owner,owner);
 assert.equal(JSON.parse(f.secrets.get('pending_'+same)).amount_cents,111);
});
test('simultaneous rebase and foreign enqueue cannot share a new global SecureStore request ID',async()=>{
 const f=fixture();
 const oldId='rebase_old_request_123456789',newId='rebase_new_request_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 const started=f.holdSecretWrite('pending_'+newId);
 const first=f.queue.replacePending(owner,oldId,'household_update','A',rebased);
 await started;
 await assert.rejects(()=>f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:newId,amount_cents:222}));
 f.releaseSecretWrite();
 await first;
 assert.equal(f.rows.get(newId)?.owner,owner);
 assert.equal(JSON.parse(f.secrets.get('pending_'+newId)).entry_id,'entry-1');
});

test('same-owner stale staging and cleanup receipt recover together after restart',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 f.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T12:00:00.000Z'}));
 const after=f.restart();
 after.setSnapshot({snapshot_version:1,households:[],shared_entries:[],personal_entries:[]});
 const result=await after.queue.syncPending(owner,after.api);
 assert.equal(result.sent,0);
 assert.equal(result.remaining,0);
 assert.equal(after.rows.has(id),false);
 assert.equal(after.cleanup.has(id),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(after.secrets.has('pending_staging_'+encodeURIComponent(owner)),false);
 assert.equal(after.writes(),0);
});
test('foreign cleanup reservation cannot be swept by staged recovery after restart',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner:'other-user-synthetic'});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 f.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T12:00:00.000Z'}));
 const after=f.restart();
 await assert.rejects(()=>after.queue.recoverStagedPending(owner));
 assert.equal(after.rows.has(id),false);
 assert.equal(after.cleanup.get(id)?.owner,'other-user-synthetic');
 assert.equal(after.secrets.has('pending_'+id),true);
 assert.equal(after.secrets.has('pending_staging_'+encodeURIComponent(owner)),true);
});

test('restart after SecureStore deletion but before cleanup receipt deletion is idempotent',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 f.setCleanupMarkerDeleteFailure(true);
 await assert.rejects(()=>f.queue.reconcileReceipts(owner,f.api));
 assert.equal(f.rows.has(id),false);
 assert.equal(f.secrets.has('pending_'+id),false);
 assert.equal(f.cleanup.get(id)?.owner,owner);
 const after=f.restart();
 const confirmed=await after.queue.reconcileReceipts(owner,after.api);
 assert.equal(confirmed,0);
 assert.equal(after.cleanup.has(id),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(after.writes(),0);
});
test('staging marker deletion failure preserves cleanup ownership for retry after restart',async()=>{
 const f=fixture();
 f.cleanup.set(id,{request_id:id,owner});
 f.secrets.set('pending_'+id,JSON.stringify(payload));
 const stageKey='pending_staging_'+encodeURIComponent(owner);
 f.secrets.set(stageKey,JSON.stringify({owner,id,kind:'household',householdId:'A',createdAt:'2026-11-21T12:00:00.000Z'}));
 f.setSecretDeleteFailureKey(stageKey);
 await assert.rejects(()=>f.queue.reconcileReceipts(owner,f.api));
 assert.equal(f.rows.has(id),false);
 assert.equal(f.cleanup.get(id)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+id),true);
 assert.equal(f.secrets.has(stageKey),true);
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.cleanup.has(id),false);
 assert.equal(after.secrets.has('pending_'+id),false);
 assert.equal(after.secrets.has(stageKey),false);
 assert.equal(after.writes(),0);
});

test('failed enqueue releases global request-ID lock for another account',async()=>{
 const f=fixture();
 const shared='failed_enqueue_lock_123456789';
 f.setSecretSetFailureKey('pending_'+shared);
 await assert.rejects(()=>f.queue.enqueuePending(owner,'personal',null,{request_id:shared,amount_cents:100}));
 f.setSecretSetFailureKey(null);
 await f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:shared,amount_cents:200});
 assert.equal(f.rows.get(shared)?.owner,'other-user-synthetic');
 assert.equal(JSON.parse(f.secrets.get('pending_'+shared)).amount_cents,200);
});
test('failed rebase releases global request-ID lock without stealing durable cleanup',async()=>{
 const f=fixture();
 const oldId='failed_rebase_old_123456789',newId='failed_rebase_new_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setSecretSetFailureKey('pending_'+newId);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 f.setSecretSetFailureKey(null);
 // Runtime lock was released; the durable cleanup receipt, not the lock,
 // must prevent another owner from taking the failed rebase's request ID.
 await assert.rejects(()=>f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:newId}));
 assert.equal(f.cleanup.get(newId)?.owner,owner);
 assert.equal(f.rows.get(oldId)?.owner,owner);
});

test('rebase cleanup marker DELETE failure rolls back swap and restart clears new orphan',async()=>{
 const f=fixture();
 const oldId='rebase_cleanup_fail_old_123456789',newId='rebase_cleanup_fail_new_123456789';
 const original={request_id:oldId,entry_id:'entry-1',changes:{expected_version:1,amount_cents:1234}};
 const rebased={...original,request_id:newId,changes:{...original.changes,expected_version:2}};
 await f.queue.enqueuePending(owner,'household_update','A',original);
 f.setCleanupMarkerDeleteFailure(true);
 await assert.rejects(()=>f.queue.replacePending(owner,oldId,'household_update','A',rebased));
 assert.equal(f.rows.get(oldId)?.owner,owner);
 assert.equal(f.rows.has(newId),false);
 assert.equal(f.cleanup.get(newId)?.owner,owner);
 assert.equal(f.cleanup.has(oldId),false);
 assert.equal(f.secrets.has('pending_'+newId),true);
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.rows.get(oldId)?.owner,owner);
 assert.equal(after.rows.has(newId),false);
 assert.equal(after.cleanup.has(newId),false);
 assert.equal(after.secrets.has('pending_'+newId),false);
 assert.equal(after.secrets.has('pending_'+oldId),true);
 assert.equal(after.writes(),0);
});

test('cleanup failure after first acknowledged receipt resumes remaining receipts without replay',async()=>{
 const f=fixture();
 const first='receipt_cleanup_first_123456789',second='receipt_cleanup_second_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:first,amount_cents:100});
 await f.queue.enqueuePending(owner,'personal',null,{request_id:second,amount_cents:200});
 f.api.getSyncReceipts=async ids=>({acknowledged:ids});
 f.setCleanupMarkerDeleteFailure(true);
 await assert.rejects(()=>f.queue.reconcileReceipts(owner,f.api));
 assert.equal(f.rows.has(first),false);
 assert.equal(f.cleanup.get(first)?.owner,owner);
 assert.equal(f.rows.get(second)?.owner,owner);
 assert.equal(f.secrets.has('pending_'+first),false);
 const after=f.restart();
 after.api.getSyncReceipts=async ids=>({acknowledged:ids});
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),1);
 assert.equal(after.rows.size,0);
 assert.equal(after.cleanup.size,0);
 assert.equal(after.secrets.has('pending_'+first),false);
 assert.equal(after.secrets.has('pending_'+second),false);
 assert.equal(after.writes(),0);
});

test('sync reports receipt-cleanup failure without replay and resumes after restart',async()=>{
 const f=fixture();
 const first='sync_cleanup_first_123456789',second='sync_cleanup_second_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:first,amount_cents:100});
 await f.queue.enqueuePending(owner,'personal',null,{request_id:second,amount_cents:200});
 f.api.getSyncReceipts=async ids=>({acknowledged:ids});
 f.setCleanupMarkerDeleteFailure(true);
 const blocked=await f.queue.syncPending(owner,f.api);
 assert.equal(blocked.sent,0);
 assert.equal(blocked.remaining,1);
 assert.equal(blocked.error.kind,'receipts');
 assert.equal(f.writes(),0);
 assert.equal(f.cleanup.get(first)?.owner,owner);
 assert.equal(f.rows.get(second)?.owner,owner);
 const after=f.restart();
 after.api.getSyncReceipts=async ids=>({acknowledged:ids});
 const recovered=await after.queue.syncPending(owner,after.api);
 assert.equal(recovered.sent,0);
 assert.equal(recovered.remaining,0);
 assert.equal(after.rows.size,0);
 assert.equal(after.cleanup.size,0);
 assert.equal(after.writes(),0);
});

test('foreign account sync cannot complete another owner cleanup after partial receipt failure',async()=>{
 const f=fixture();
 const first='owner_cleanup_first_123456789',second='owner_cleanup_second_123456789';
 const foreign='owner_cleanup_foreign_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:first,amount_cents:100});
 await f.queue.enqueuePending(owner,'personal',null,{request_id:second,amount_cents:200});
 await f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:foreign,amount_cents:300});
 f.api.getSyncReceipts=async ids=>({acknowledged:ids.filter(x=>x!==foreign)});
 f.setCleanupMarkerDeleteFailure(true);
 await assert.rejects(()=>f.queue.reconcileReceipts(owner,f.api));
 const after=f.restart();
 after.api.getSyncReceipts=async ids=>({acknowledged:ids.filter(x=>x!==foreign)});
 assert.equal(await after.queue.reconcileReceipts('other-user-synthetic',after.api),0);
 assert.equal(after.cleanup.get(first)?.owner,owner);
 assert.equal(after.rows.get(second)?.owner,owner);
 assert.equal(after.rows.get(foreign)?.owner,'other-user-synthetic');
 assert.equal(after.secrets.has('pending_'+foreign),true);
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),1);
 assert.equal(after.cleanup.has(first),false);
 assert.equal(after.rows.has(second),false);
 assert.equal(after.rows.get(foreign)?.owner,'other-user-synthetic');
 assert.equal(after.writes(),0);
});

test('restart clears orphaned conflict after failure between queue deletion and conflict deletion',async()=>{
 const f=fixture();
 const request='orphan_conflict_request_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:request,amount_cents:100});
 f.conflicts.set(request,{request_id:request,owner,kind:'personal'});
 f.setConflictDeleteFailure(true);
 await assert.rejects(()=>f.queue.removePending(owner,request));
 assert.equal(f.rows.has(request),false);
 assert.equal(f.cleanup.get(request)?.owner,owner);
 assert.equal(f.conflicts.has(request),true);
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.cleanup.has(request),false);
 assert.equal(after.conflicts.has(request),false);
 assert.equal(after.secrets.has('pending_'+request),false);
 assert.equal((await after.queue.listSyncConflicts(owner)).length,0);
 assert.equal(after.writes(),0);
});

test('cleanup marker failure after conflict removal retries idempotently after restart',async()=>{
 const f=fixture();
 const request='conflict_cleanup_retry_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:request,amount_cents:100});
 f.conflicts.set(request,{request_id:request,owner,kind:'personal'});
 f.setCleanupMarkerDeleteFailure(true);
 await assert.rejects(()=>f.queue.removePending(owner,request));
 assert.equal(f.rows.has(request),false);
 assert.equal(f.secrets.has('pending_'+request),false);
 assert.equal(f.conflicts.has(request),false);
 assert.equal(f.cleanup.get(request)?.owner,owner);
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.cleanup.has(request),false);
 assert.equal((await after.queue.listSyncConflicts(owner)).length,0);
 assert.equal(after.writes(),0);
});
test('SecureStore deletion failure retains conflict and cleanup ownership until retry',async()=>{
 const f=fixture();
 const request='conflict_secret_retry_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:request,amount_cents:100});
 f.conflicts.set(request,{request_id:request,owner,kind:'personal'});
 f.setSecretDeleteFailureKey('pending_'+request);
 await assert.rejects(()=>f.queue.removePending(owner,request));
 assert.equal(f.rows.has(request),false);
 assert.equal(f.secrets.has('pending_'+request),true);
 // removePending clears the conflict before attempting SecureStore cleanup.
 assert.equal(f.conflicts.has(request),false);
 assert.equal(f.cleanup.get(request)?.owner,owner);
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.cleanup.has(request),false);
 assert.equal(after.secrets.has('pending_'+request),false);
 assert.equal((await after.queue.listSyncConflicts(owner)).length,0);
 assert.equal(after.writes(),0);
});

test('cleanup recovery of one owner cannot delete another account conflict marker',async()=>{
 const f=fixture();
 const first='cleanup_owner_conflict_123456789',foreign='foreign_owner_conflict_123456789';
 await f.queue.enqueuePending(owner,'personal',null,{request_id:first,amount_cents:100});
 await f.queue.enqueuePending('other-user-synthetic','personal',null,{request_id:foreign,amount_cents:200});
 f.conflicts.set(first,{request_id:first,owner,kind:'personal'});
 f.conflicts.set(foreign,{request_id:foreign,owner:'other-user-synthetic',kind:'personal'});
 f.setConflictDeleteFailure(true);
 await assert.rejects(()=>f.queue.removePending(owner,first));
 const after=f.restart();
 assert.equal(await after.queue.reconcileReceipts(owner,after.api),0);
 assert.equal(after.conflicts.has(first),false);
 assert.equal(after.cleanup.has(first),false);
 assert.equal(after.conflicts.get(foreign)?.owner,'other-user-synthetic');
 assert.equal(after.rows.get(foreign)?.owner,'other-user-synthetic');
 assert.equal(after.secrets.has('pending_'+foreign),true);
 assert.equal((await after.queue.listSyncConflicts('other-user-synthetic')).length,1);
 assert.equal(after.writes(),0);
});
