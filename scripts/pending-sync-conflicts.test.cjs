'use strict';
const {test:nodeTest}=require('node:test');
// Each concurrency test has a deadline: unresolved gates must fail, not hang CI.
const test=(name,fn)=>nodeTest(name,{timeout:5000},fn);
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../mobile/src/pendingSync.js'),'utf8')
 .replace("import * as SQLite from 'expo-sqlite';",'')
 .replace("import * as SecureStore from 'expo-secure-store';",'')
 .replace(/export async function /g,'async function ');
function harness(){
 const rows=new Map(),secrets=new Map(),conflictRows=new Map(),backupStages=new Map(),restoreGates=new Map(),calls=[];
 let blockWrite=null;
 const db={
  execAsync:async()=>{},
  withTransactionAsync:async fn=>fn(),
  getFirstAsync:async(sql,...args)=>{if(sql.startsWith('SELECT COUNT(*)'))return {total:[...rows.values()].filter(r=>r.owner===args[0]).length};if(sql.includes('FROM pending_restore_gate'))return restoreGates.get(args[0])||null;if(sql.includes('FROM pending_conflicts')){const [,id]=args;return conflictRows.get(id)||null}return rows.get(args[0])||null},
  getAllAsync:async(sql,owner)=>sql.includes('FROM pending_backup_stage')?[...backupStages.values()].filter(r=>r.owner===owner):sql.includes('FROM pending_conflicts')?[...conflictRows.values()].filter(r=>r.owner===owner):[...rows.values()].filter(r=>r.owner===owner).sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id)),
  runAsync:async(sql,...args)=>{
   if(sql.startsWith('INSERT INTO pending_backup_stage')){const [request_id,owner,kind,household_id,created_at,payload_key,conflict_kind]=args;backupStages.set(request_id,{request_id,owner,kind,household_id,created_at,payload_key,conflict_kind});return {changes:1}}
   if(sql.startsWith('DELETE FROM pending_backup_stage')){const [owner,id]=args;if(backupStages.get(id)?.owner===owner){backupStages.delete(id);return {changes:1}}return {changes:0}}
   if(sql.startsWith('INSERT INTO pending_restore_gate')){const [owner,restore_id,created_at]=args;restoreGates.set(owner,{owner,restore_id,created_at});return {changes:1}}
   if(sql.startsWith('DELETE FROM pending_restore_gate')){const [owner,restore_id]=args;if(restoreGates.get(owner)?.restore_id===restore_id){restoreGates.delete(owner);return {changes:1}}return {changes:0}}
   if(sql.startsWith('INSERT OR IGNORE INTO pending_conflicts')){const [request_id,owner,kind]=args;conflictRows.set(request_id,{request_id,owner,kind});return {changes:1}}
   if(sql.startsWith('DELETE FROM pending_conflicts')){const [owner,id]=args;const match=conflictRows.get(id);if(match&&match.owner===owner){conflictRows.delete(id);return {changes:1}}return {changes:0}}
   if(sql.startsWith('INSERT INTO pending(')){const [id,owner,kind,household_id,payload,created_at]=args;rows.set(id,{id,owner,kind,household_id,payload,created_at});return {changes:1}}
   if(sql.startsWith('DELETE FROM pending')){const [owner,id]=args;const match=rows.get(id);if(match&&match.owner===owner){rows.delete(id);return {changes:1}}return {changes:0}}
   throw Error('unexpected SQL: '+sql);
  }
 };
 const context={SQLite:{openDatabaseAsync:async()=>db},SecureStore:{getItemAsync:async k=>secrets.get(k)||null,setItemAsync:async(k,v)=>{if(blockWrite)await blockWrite(k);secrets.set(k,v)},deleteItemAsync:async k=>{secrets.delete(k)}},Map,Set,Date,JSON,Error,Promise};
 vm.createContext(context);
 vm.runInContext(source+'\nthis.outbox={enqueuePending,replacePending,discardPending,listPending,countPending,listSyncConflicts,syncPending,reconcilePending,reconcileReceipts,exportPendingBackup,previewPendingBackup,mergePendingBackup,beginPendingRestore,completePendingRestore,hasPendingRestoreGate};',context);
 return {...context.outbox,syncPending:(owner,api)=>context.outbox.syncPending(owner,{getSyncReceipts:async()=>({acknowledged:[]}),...api}),rows,secrets,conflictRows,backupStages,restoreGates,calls,setBlockWrite:fn=>{blockWrite=fn}};
}
const uuid=n=>('00000000-0000-4000-8000-'+String(n).padStart(12,'0'));
test('409 on one entry does not block unrelated writes but blocks dependent writes',async()=>{
 const h=harness(),owner='user1';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(1),entry_id:'a',changes:{expected_version:1,amount_cents:300}});
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(2),entry_id:'a',changes:{expected_version:2,amount_cents:400}});
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(3),entry_id:'b',changes:{expected_version:1,amount_cents:500}});
 const attempted=[];
 const api={updatePersonalEntry:async(id)=>{attempted.push(id);if(id==='a')throw Object.assign(new Error('stale'),{status:409})}};
 const result=await h.syncPending(owner,api);
 assert.deepEqual(attempted,['a','b']);
 assert.equal(result.sent,1);assert.equal(result.remaining,2);
 assert.equal(result.conflicts.length,1);assert.equal(result.error.status,409);
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(1),uuid(2)]);
});
test('network errors stop replay and preserve all unconfirmed writes',async()=>{
 const h=harness(),owner='user2';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(4),entry_id:'a',changes:{expected_version:1}});
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(5),entry_id:'b',changes:{expected_version:1}});
 let calls=0;
 const result=await h.syncPending(owner,{updatePersonalEntry:async()=>{calls++;throw new Error('offline')}});
 assert.equal(calls,1);assert.equal(result.sent,0);assert.equal(result.remaining,2);
 assert.equal(result.error.status,null);assert.equal((await h.listPending(owner)).length,2);
});
test('receipts clear only authenticated confirmed request IDs',async()=>{
 const h=harness(),owner='user3';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(6),amount_cents:100});
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(7),amount_cents:200});
 const count=await h.reconcileReceipts(owner,{getSyncReceipts:async()=>({acknowledged:[uuid(6)]})});
 assert.equal(count,1);assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(7)]);
});

test('explicit rebase atomically replaces old request and preserves queue position',async()=>{
 const h=harness(),owner='rebasing';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(8),entry_id:'a',changes:{expected_version:1}});
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(9),entry_id:'b',changes:{expected_version:1}});
 await h.replacePending(owner,uuid(8),'personal_update',null,{request_id:uuid(10),entry_id:'a',changes:{expected_version:2}});
 assert.deepEqual((await h.listPending(owner)).map(item=>item.id),[uuid(10),uuid(9)]);
 assert.equal(h.rows.has(uuid(8)),false);
 assert.equal(h.secrets.has('pending_'+uuid(8)),false);
});
test('failed secure staging retains original queued change',async()=>{
 const h=harness(),owner='failure';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(11),entry_id:'a',changes:{expected_version:1}});
 await assert.rejects(h.replacePending(owner,uuid(11),'personal_update',null,{request_id:uuid(11),entry_id:'a',changes:{expected_version:2}}));
 assert.deepEqual((await h.listPending(owner)).map(item=>item.id),[uuid(11)]);
});

test('rebase holds lock while secure payload write is pending and blocks replay',async()=>{
 const h=harness(),owner='racing';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(12),entry_id:'a',changes:{expected_version:1}});
 let release,started;
 const begun=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 h.setBlockWrite(async key=>{if(key==='pending_'+uuid(13)){started();await gate}});
 const replacement=h.replacePending(owner,uuid(12),'personal_update',null,{request_id:uuid(13),entry_id:'a',changes:{expected_version:2}});
 await begun;
 let calls=0;
 await assert.rejects(h.syncPending(owner,{updatePersonalEntry:async()=>{calls++}}),/Bearbeitung der Warteschlange läuft/);
 await assert.rejects(h.replacePending(owner,uuid(12),'personal_update',null,{request_id:uuid(14),entry_id:'a',changes:{expected_version:2}}),/Synchronisierung oder Bearbeitung läuft/);
 assert.equal(calls,0);
 release();
 await replacement;
 assert.deepEqual((await h.listPending(owner)).map(item=>item.id),[uuid(13)]);
});

test('manual discard refuses to delete an in-flight server mutation',async()=>{
 const h=harness(),owner='discard-race';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(15),entry_id:'a',changes:{expected_version:1}});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const running=h.syncPending(owner,{updatePersonalEntry:async()=>{started();await gate}});
 await entered;
 await assert.rejects(h.discardPending(owner,uuid(15)),/Synchronisierung oder Bearbeitung läuft/);
 assert.equal((await h.listPending(owner)).length,1);
 release();await running;
 assert.equal((await h.listPending(owner)).length,0);
});
test('manual discard holds the lock while secure metadata is being loaded',async()=>{
 const h=harness(),owner='discard';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(16),entry_id:'a',changes:{expected_version:1}});
 await h.discardPending(owner,uuid(16));
 assert.equal((await h.listPending(owner)).length,0);
 await assert.rejects(h.discardPending(owner,uuid(16)),/nicht mehr vorhanden/);
});

test('receipt recovery is serialized with replay and never resends acknowledged writes',async()=>{
 const h=harness(),owner='receipt-replay';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(17),amount_cents:100});
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(18),amount_cents:200});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const calls=[];
 const api={
  getSyncReceipts:async ids=>{started();await gate;return {acknowledged:[uuid(17)]}},
  addPersonalEntry:async p=>{calls.push(p.request_id)}
 };
 const running=h.syncPending(owner,api);
 await entered;
 await assert.rejects(h.discardPending(owner,uuid(18)),/Synchronisierung oder Bearbeitung läuft/);
 await assert.rejects(h.replacePending(owner,uuid(18),'personal',null,{request_id:uuid(19),amount_cents:300}),/Synchronisierung oder Bearbeitung läuft/);
 release();
 const result=await running;
 assert.equal(result.sent,1);
 assert.deepEqual(calls,[uuid(18)]);
 assert.equal((await h.listPending(owner)).length,0);
});

test('409 conflict survives a new replay and blocks only dependent writes',async()=>{
 const h=harness(),owner='persist';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(20),entry_id:'a',changes:{expected_version:1}});
 let calls=0;
 await h.syncPending(owner,{updatePersonalEntry:async()=>{calls++;throw Object.assign(new Error('stale'),{status:409})}});
 assert.equal(calls,1);
 assert.equal((await h.listSyncConflicts(owner)).length,1);
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(21),entry_id:'a',changes:{expected_version:2}});
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(22),entry_id:'b',changes:{expected_version:1}});
 const sent=[];
 const result=await h.syncPending(owner,{updatePersonalEntry:async id=>{sent.push(id)}});
 assert.deepEqual(sent,['b']);
 assert.equal(result.error.status,409);
 assert.equal(result.sent,1);
 assert.deepEqual((await h.listPending(owner)).map(item=>item.id),[uuid(20),uuid(21)]);
 await h.discardPending(owner,uuid(20));
 assert.equal((await h.listSyncConflicts(owner)).length,0);
});
test('rebase removes the old persisted conflict marker',async()=>{
 const h=harness(),owner='rebase-marker';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(23),entry_id:'a',changes:{expected_version:1}});
 await h.syncPending(owner,{updatePersonalEntry:async()=>{throw Object.assign(new Error('stale'),{status:409})}});
 await h.replacePending(owner,uuid(23),'personal_update',null,{request_id:uuid(24),entry_id:'a',changes:{expected_version:2}});
 assert.equal((await h.listSyncConflicts(owner)).length,0);
});

test('offline metadata count is owner scoped and does not decrypt payloads',async()=>{
 const h=harness();
 await h.enqueuePending('owner-A','personal',null,{request_id:uuid(25),amount_cents:111});
 await h.enqueuePending('owner-B','personal',null,{request_id:uuid(26),amount_cents:222});
 h.secrets.delete('pending_'+uuid(25));
 assert.equal(await h.countPending('owner-A'),1);
 assert.equal(await h.countPending('owner-B'),1);
 assert.equal(await h.countPending('unknown'),0);
 await assert.rejects(h.listPending('owner-A'),/nicht lesbar/);
});

test('new offline enqueue cannot race an in-flight replay',async()=>{
 const h=harness(),owner='enqueue-race';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(27),amount_cents:100});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const running=h.syncPending(owner,{addPersonalEntry:async()=>{started();await gate}});
 await entered;
 const queued=h.enqueuePending(owner,'personal',null,{request_id:uuid(28),amount_cents:200});
 assert.equal((await h.listPending(owner)).length,1);
 release();await running;await queued;
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(28)]);
});
test('staged secure write blocks replay and competing queue edits',async()=>{
 const h=harness(),owner='enqueue-stage';
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 h.setBlockWrite(async key=>{if(key==='pending_'+uuid(29)){started();await gate}});
 const writing=h.enqueuePending(owner,'personal',null,{request_id:uuid(29),amount_cents:100});
 await entered;
 await assert.rejects(h.syncPending(owner,{}),/Bearbeitung der Warteschlange läuft/);
 await assert.rejects(h.discardPending(owner,uuid(29)),/Synchronisierung oder Bearbeitung läuft/);
 release();await writing;
 assert.equal((await h.listPending(owner)).length,1);
});
test('snapshot acknowledgement refuses to remove an in-flight mutation',async()=>{
 const h=harness(),owner='snapshot-race';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(30),amount_cents:100});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const running=h.syncPending(owner,{addPersonalEntry:async()=>{started();await gate}});
 await entered;
 await assert.rejects(h.reconcilePending(owner,[{request_id:uuid(30)}],{}),/Synchronisierung oder Bearbeitung läuft/);
 release();await running;
 assert.equal((await h.listPending(owner)).length,0);
});

test('two concurrent offline writes serialize without overwriting each other',async()=>{
 const h=harness(),owner='two-writes';
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 h.setBlockWrite(async key=>{if(key==='pending_'+uuid(31)){started();await gate}});
 const first=h.enqueuePending(owner,'personal',null,{request_id:uuid(31),amount_cents:100});
 await entered;
 const second=h.enqueuePending(owner,'personal',null,{request_id:uuid(32),amount_cents:200});
 assert.equal((await h.countPending(owner)),0);
 release();
 await Promise.all([first,second]);
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(31),uuid(32)]);
});
test('queued write proceeds after failed replay without losing its request ID',async()=>{
 const h=harness(),owner='replay-fails';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(33),amount_cents:100});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const replay=h.syncPending(owner,{addPersonalEntry:async()=>{started();await gate;throw new Error('network')}});
 await entered;
 const writing=h.enqueuePending(owner,'personal',null,{request_id:uuid(34),amount_cents:200});
 release();await replay;await writing;
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(33),uuid(34)]);
});

test('separate receipt recovery never claims success during active replay',async()=>{
 const h=harness(),owner='receipts-busy';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(35),amount_cents:100});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const replay=h.syncPending(owner,{addPersonalEntry:async()=>{started();await gate}});
 await entered;
 await assert.rejects(h.reconcileReceipts(owner,{getSyncReceipts:async()=>({acknowledged:[]})}),/Synchronisierung oder Bearbeitung läuft/);
 release();await replay;
 assert.equal((await h.countPending(owner)),0);
});

test('offline write waits for a slow receipt check and is preserved',async()=>{
 const h=harness(),owner='receipt-write';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(36),amount_cents:100});
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 const checking=h.reconcileReceipts(owner,{getSyncReceipts:async()=>{started();await gate;return {acknowledged:[uuid(36)]}}});
 await entered;
 const queued=h.enqueuePending(owner,'personal',null,{request_id:uuid(37),amount_cents:200});
 release();await checking;await queued;
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(37)]);
});

test('waiting write proceeds after a failed secure-store staging attempt',async()=>{
 const h=harness(),owner='failed-stage-wait';
 let release,started;
 const entered=new Promise(resolve=>{started=resolve});
 const gate=new Promise(resolve=>{release=resolve});
 h.setBlockWrite(async key=>{if(key==='pending_'+uuid(38)){started();await gate;throw new Error('secure store unavailable')}});
 const failed=h.enqueuePending(owner,'personal',null,{request_id:uuid(38),amount_cents:100});
 await entered;
 const next=h.enqueuePending(owner,'personal',null,{request_id:uuid(39),amount_cents:200});
 release();
 await assert.rejects(failed,/secure store unavailable/);
 await next;
 assert.deepEqual((await h.listPending(owner)).map(item=>item.id),[uuid(39)]);
});

test('receipt outage returns a structured error and does not replay uncertain writes',async()=>{
 const h=harness(),owner='receipt-outage';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(40),amount_cents:100});
 let writes=0;
 const result=await h.syncPending(owner,{
  getSyncReceipts:async()=>{throw Object.assign(new Error('receipt service offline'),{status:503})},
  addPersonalEntry:async()=>{writes++}
 });
 assert.equal(result.sent,0);
 assert.equal(result.remaining,1);
 assert.equal(result.error.status,503);
 assert.equal(result.error.kind,'receipts');
 assert.equal(writes,0);
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(40)]);
});
test('invalid receipt IDs stop replay before any unconfirmed mutation',async()=>{
 const h=harness(),owner='receipt-invalid';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(41),amount_cents:100});
 let writes=0;
 const result=await h.syncPending(owner,{
  getSyncReceipts:async()=>({acknowledged:[uuid(42)]}),
  addPersonalEntry:async()=>{writes++}
 });
 assert.equal(result.sent,0);
 assert.equal(result.remaining,1);
 assert.match(result.error.message,/Unbekannte Synchronisierungsbestätigung/);
 assert.equal(writes,0);
 assert.equal((await h.countPending(owner)),1);
});

test('corrupted protected payload is never replayed or silently deleted',async()=>{
 const h=harness(),owner='corrupt-payload';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(43),amount_cents:100});
 h.secrets.set('pending_'+uuid(43),'{bad-json');
 await assert.rejects(h.listPending(owner),/beschädigt/);
 let writes=0;
 const result=await h.syncPending(owner,{addPersonalEntry:async()=>{writes++}});
 assert.match(result.error.message,/beschädigt/);
 assert.equal(result.remaining,1);
 assert.equal(writes,0);
 assert.equal(await h.countPending(owner),1);
});
test('mismatched protected request ID cannot be replayed as another operation',async()=>{
 const h=harness(),owner='mismatched-payload';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(44),amount_cents:100});
 h.secrets.set('pending_'+uuid(44),JSON.stringify({request_id:uuid(45),amount_cents:999}));
 await assert.rejects(h.listPending(owner),/stimmt nicht überein/);
 assert.equal(await h.countPending(owner),1);
});

test('structurally malformed mutations fail closed before receipt lookup or replay',async()=>{
 const h=harness(),owner='malformed-structure';
 await h.enqueuePending(owner,'personal_update',null,{request_id:uuid(52),entry_id:'entry-a'});
 await h.enqueuePending(owner,'personal_delete',null,{request_id:uuid(53),entry_id:'entry-b',expected_version:'1'});
 let receiptCalls=0,writes=0;
 const result=await h.syncPending(owner,{
  getSyncReceipts:async()=>{receiptCalls++;return {acknowledged:[]}},
  updatePersonalEntry:async()=>{writes++},
  queueDeletePersonalEntry:async()=>{writes++}
 });
 assert.equal(receiptCalls,0);
 assert.equal(writes,0);
 assert.equal(result.error.kind,'receipts');
 assert.match(result.error.message,/strukturell/);
 assert.equal(result.remaining,2);
 assert.equal(await h.countPending(owner),2);
 });

test('receipt response with a valid ID followed by an unknown ID removes neither',async()=>{
 const h=harness(),owner='receipt-atomic-validate';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(46),amount_cents:100});
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(47),amount_cents:200});
 let writes=0;
 const result=await h.syncPending(owner,{
  getSyncReceipts:async()=>({acknowledged:[uuid(46),uuid(48)]}),
  addPersonalEntry:async()=>{writes++}
 });
 assert.equal(result.sent,0);
 assert.equal(result.remaining,2);
 assert.match(result.error.message,/Unbekannte Synchronisierungsbestätigung/);
 assert.equal(writes,0);
 assert.deepEqual((await h.listPending(owner)).map(x=>x.id),[uuid(46),uuid(47)]);
});
test('duplicate receipt ID cannot partially acknowledge a pending batch',async()=>{
 const h=harness(),owner='receipt-duplicate';
 await h.enqueuePending(owner,'personal',null,{request_id:uuid(49),amount_cents:100});
 const result=await h.syncPending(owner,{
  getSyncReceipts:async()=>({acknowledged:[uuid(49),uuid(49)]}),
  addPersonalEntry:async()=>{throw new Error('must not replay')}
 });
 assert.equal(result.remaining,1);
 assert.match(result.error.message,/Unbekannte Synchronisierungsbestätigung/);
 assert.equal(await h.countPending(owner),1);
});

test('restart recovery restores a staged secure payload before receipt checks',async()=>{
 const h=harness(),owner='restart-recovery',id=uuid(50);
 h.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({owner,id,kind:'personal',householdId:null,createdAt:'2026-11-19T09:00:00.000Z'}));
 h.secrets.set('pending_'+id,JSON.stringify({request_id:id,amount_cents:100}));
 const result=await h.syncPending(owner,{getSyncReceipts:async ids=>({acknowledged:ids}),addPersonalEntry:async()=>{throw Error('already confirmed')}});
 assert.equal(result.sent,0);
 assert.equal(result.remaining,0);
 assert.equal(h.secrets.has('pending_staging_'+encodeURIComponent(owner)),false);
 assert.equal(await h.countPending(owner),0);
});
test('incomplete crash staging remains visible and blocks unsafe replay',async()=>{
 const h=harness(),owner='incomplete-recovery',id=uuid(51);
 h.secrets.set('pending_staging_'+encodeURIComponent(owner),JSON.stringify({owner,id,kind:'personal',householdId:null,createdAt:'2026-11-19T09:00:00.000Z'}));
 let writes=0;
 const result=await h.syncPending(owner,{addPersonalEntry:async()=>{writes++}});
 assert.match(result.error.message,/unvollständig/);
 assert.equal(writes,0);
 assert.equal(h.secrets.has('pending_staging_'+encodeURIComponent(owner)),true);
});
test('encrypted backup export includes pending create, update and conflict metadata without credentials',async()=>{
 const h=harness(),owner='backup-owner',id=uuid(52),update=uuid(53);
 await h.enqueuePending(owner,'personal',null,{request_id:id,amount_cents:-1234,booked_on:'2026-12-11',merchant:'Synthetischer Markt',category:'Lebensmittel'});
 await h.enqueuePending(owner,'personal_update',null,{request_id:update,entry_id:'entry-5',changes:{expected_version:3,amount_cents:-1300}});
 await h.syncPending(owner,{addPersonalEntry:async()=>{throw Object.assign(new Error('version'),{status:409})},updatePersonalEntry:async()=>{throw Object.assign(new Error('version'),{status:409})}});
 const backup=await h.exportPendingBackup(owner);
 assert.equal(backup.owner,owner);assert.deepEqual(backup.entries.map(x=>x.id),[id,update]);
 assert.deepEqual(backup.conflicts.map(x=>x.request_id),[id,update]);
 assert.equal(Object.hasOwn(backup.entries[0],'owner'),false);
 assert.equal(JSON.stringify(backup).includes('password'),false);
 assert.equal(JSON.stringify(await h.previewPendingBackup(owner,backup)),JSON.stringify({entries:2,conflicts:2}));
});
test('backup merge is additive, repeatable and retains conflicts and unrelated local work',async()=>{
 const source=harness(),destination=harness(),owner='portable-owner';
 const incoming=uuid(54),existing=uuid(55),extra=uuid(56);
 await source.enqueuePending(owner,'household', 'household-9',{request_id:incoming,amount_cents:900,booked_on:'2026-12-10',merchant:'Synthetisch',category:null,visibility:'shared'});
 await source.syncPending(owner,{addHouseholdEntry:async()=>{throw Object.assign(new Error('version'),{status:409})}});
 const bundle=await source.exportPendingBackup(owner);
 await destination.enqueuePending(owner,'personal',null,{request_id:existing,amount_cents:100});
 await destination.enqueuePending(owner,'personal',null,{request_id:extra,amount_cents:200});
 assert.equal(JSON.stringify(await destination.mergePendingBackup(owner,bundle)),JSON.stringify({added:1,alreadyPresent:0,conflicts:1}));
 assert.equal(JSON.stringify(await destination.mergePendingBackup(owner,bundle)),JSON.stringify({added:0,alreadyPresent:1,conflicts:1}));
 const queue=await destination.listPending(owner);
 assert.deepEqual(queue.map(x=>x.id),[incoming,existing,extra]);
 assert.deepEqual((await destination.listSyncConflicts(owner)).map(x=>x.request_id),[incoming]);
 assert.equal(destination.backupStages.size,0);
});
test('backup merge rejects other accounts, credential-like fields, and changed duplicate IDs without queue mutation',async()=>{
 const h=harness(),owner='backup-isolation',id=uuid(57);
 await h.enqueuePending(owner,'personal',null,{request_id:id,amount_cents:100});
 const backup=await h.exportPendingBackup(owner);
 await assert.rejects(h.mergePendingBackup('other-account',backup),/anderen Konto/);
 const credential={...backup,entries:backup.entries.map(x=>({...x,payload:{...x.payload,access_token:'not-a-real-token'}}))};
 await assert.rejects(h.mergePendingBackup(owner,credential),/ungültig|geheimnisfrei/);
 const changed={...backup,entries:backup.entries.map(x=>({...x,payload:{...x.payload,amount_cents:200}}))};
 await assert.rejects(h.mergePendingBackup(owner,changed),/abweichenden lokalen Buchung/);
 assert.equal(await h.countPending(owner),1);
 assert.equal(h.backupStages.size,0);
});
test('interrupted backup restore resumes from protected staging without duplicate queue entries',async()=>{
 const source=harness(),destination=harness(),owner='backup-resume',id=uuid(58);
 await source.enqueuePending(owner,'personal',null,{request_id:id,amount_cents:321,booked_on:'2026-12-11'});
 const bundle=await source.exportPendingBackup(owner);
 destination.setBlockWrite(key=>{if(key==='pending_'+id)throw new Error('synthetic SecureStore interruption')});
 await assert.rejects(destination.mergePendingBackup(owner,bundle),/synthetic SecureStore interruption/);
 assert.equal(destination.rows.size,0);
 assert.equal(destination.backupStages.size,1);
 destination.setBlockWrite(null);
 const restored=await destination.listPending(owner);
 assert.equal(restored.length,1);assert.equal(restored[0].payload.amount_cents,321);
 assert.equal(destination.backupStages.size,0);
 assert.equal((await destination.mergePendingBackup(owner,bundle)).added,0);
 assert.equal((await destination.listPending(owner)).length,1);
});
test('persistent household restore gate blocks every sync acknowledgement and manual queue edit until commit',async()=>{
 const h=harness(),owner='restore-gated',id=uuid(59),calls=[];
 await h.enqueuePending(owner,'personal',null,{request_id:id,amount_cents:500});
 await h.beginPendingRestore(owner,'backup-restore-1');
 assert.equal(await h.hasPendingRestoreGate(owner),true);
 const result=await h.syncPending(owner,{getSyncReceipts:async()=>{calls.push('receipt');return {acknowledged:[id]}},addPersonalEntry:async()=>{calls.push('write')}});
 assert.equal(result.sent,0);assert.equal(result.remaining,1);assert.equal(result.error.kind,'restore');assert.deepEqual(calls,[]);
	await assert.rejects(h.reconcileReceipts(owner,{getSyncReceipts:async()=>{calls.push('receipt');return {acknowledged:[id]}}}),/Haushaltswiederherstellung angehalten/);
	await assert.rejects(h.discardPending(owner,id),/Haushaltswiederherstellung angehalten/);
	await assert.rejects(h.replacePending(owner,id,'personal',null,{request_id:uuid(60),amount_cents:600}),/Haushaltswiederherstellung angehalten/);
	await assert.rejects(h.beginPendingRestore(owner,'different-backup'),/Andere Haushaltswiederherstellung/);
 await assert.rejects(h.completePendingRestore(owner,'different-backup'),/Andere Haushaltswiederherstellung/);
	assert.equal(await h.hasPendingRestoreGate(owner),true,'another restore cannot replace the durable gate');
 assert.equal((await h.listPending(owner)).length,1);assert.deepEqual(calls,[]);
 assert.equal(JSON.stringify(await h.completePendingRestore(owner,'backup-restore-1')),JSON.stringify({released:true}));
 assert.equal(await h.hasPendingRestoreGate(owner),false);
 const resumed=await h.syncPending(owner,{addPersonalEntry:async()=>calls.push('write')});
 assert.equal(resumed.sent,1);assert.deepEqual(calls,['write']);
});
test('restore gate waits for an in-flight replay before pausing and is durable in queue metadata',async()=>{
 const h=harness(),owner='restore-waits',id=uuid(61);let finishReplay;
 await h.enqueuePending(owner,'personal',null,{request_id:id,amount_cents:700});
 const replay=h.syncPending(owner,{addPersonalEntry:async()=>new Promise(resolve=>{finishReplay=resolve})});
 while(!finishReplay)await new Promise(resolve=>setImmediate(resolve));
 let gateStarted=false;
 const starting=h.beginPendingRestore(owner,'backup-restore-2').then(result=>{gateStarted=true;return result});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(gateStarted,false);
 finishReplay();await replay;
 assert.equal(JSON.stringify(await starting),JSON.stringify({blocked:true,restoreId:'backup-restore-2'}));
 assert.equal(await h.hasPendingRestoreGate(owner),true);
 assert.equal(await h.countPending(owner),0);
});
