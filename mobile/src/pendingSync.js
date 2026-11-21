// Development-only outbox. New payloads use OS-protected SecureStore; legacy plaintext rows are migrated on read.
// This does not encrypt the app's other SQLite databases or the backend.
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import {planPendingConflicts} from './phase2ConflictPlanner.mjs';
import {authorizePendingReplay} from './phase2ReplayAccessGate.mjs';
import {assertSafeManualRebase} from './phase2ManualRebaseGuard.mjs';
import {dependentMutationIds} from './phase2ReplayDependencies.mjs';
import {blockReplayAtConflict} from './phase2ReplayConflictOrder.mjs';
import {assertSameRebasedChange} from './phase2RebasePayloadGuard.mjs';
let connection;
const activeSyncs=new Map();
const activeReplacements=new Set();
// SecureStore keys are global to this app, not scoped by account. Serialize
// writers for the same request ID across owners within one JS runtime.
const activeRequestWrites=new Set();
function reserveRequestWrite(id){
 if(activeRequestWrites.has(id))throw new Error('Buchungskennung wird bereits bearbeitet; bitte erneut versuchen');
 activeRequestWrites.add(id);
}
function releaseRequestWrite(id){activeRequestWrites.delete(id)}
const pendingWriteWaiters=new Map();
const ownerIdleWaiters=new Map();
function notifyOwnerIdle(owner){const waiters=ownerIdleWaiters.get(owner);if(waiters){ownerIdleWaiters.delete(owner);for(const wake of waiters)wake()}}
// Queue new writes behind an in-flight replay or local edit instead of losing the user's action.
// Manual discard and rebase remain explicit and reject while the queue is busy.
async function waitForOwner(owner){
 while(activeSyncs.has(owner)||activeReplacements.has(owner)){
  const running=activeSyncs.get(owner);
  if(running){await running.catch(()=>{});continue}
  const waiter=pendingWriteWaiters.get(owner);
  if(waiter){await waiter;continue}
  // Wait for the current local edit to release its lock; never spin on microtasks.
  await new Promise(resolve=>{const waiters=ownerIdleWaiters.get(owner)||[];waiters.push(resolve);ownerIdleWaiters.set(owner,waiters)});
 }
}

const secretKey=id=>'pending_'+id; // Preserve the full request ID; no key collisions from normalization.
async function readPayload(row,{readOnly=false}={}){
 const key=secretKey(row.id);
 let secret=await SecureStore.getItemAsync(key);
 if(!secret&&row.payload){
  if(readOnly)throw new Error('Ältere Offline-Buchung muss zuerst sicher übernommen werden; keine Prüfung möglich');
  // Upgrade legacy development entries: secure write first, then erase plaintext.
  await SecureStore.setItemAsync(key,row.payload);
  await (await db()).runAsync("UPDATE pending SET payload='' WHERE id=? AND owner=? AND payload<>''",row.id,row.owner);
  secret=row.payload;
 }
 if(!secret)throw new Error('Geschützte Buchung nicht lesbar; Warteschlange nicht verändert');
 let payload;
 try{payload=JSON.parse(secret)}catch{throw new Error('Geschützte Buchung beschädigt; Warteschlange nicht verändert')}
 // Never send a secure payload under a different SQLite request ID.
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||payload.request_id!==row.id)throw new Error('Buchungskennung im geschützten Speicher stimmt nicht überein; Warteschlange nicht verändert');
 return payload;
}
async function db(){
 if(!connection){connection=SQLite.openDatabaseAsync('haushaltsapp_pending_dev.db').then(async d=>{
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending(id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, household_id TEXT, payload TEXT NOT NULL, created_at TEXT NOT NULL)');
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending_conflicts(request_id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL)');
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending_secure_cleanup(request_id TEXT PRIMARY KEY, owner TEXT NOT NULL)');
  return d;
 }).catch(e=>{connection=null;throw e})}
 return connection;
}
// A metadata-only staging marker lets the next authenticated session recover a
// crash between SecureStore payload staging and SQLite insertion.
const stagingKey=owner=>'pending_staging_'+encodeURIComponent(owner);
async function recoverStagedUnlocked(owner){
 const raw=await SecureStore.getItemAsync(stagingKey(owner));
 if(!raw)return false;
 let stage;
 try{stage=JSON.parse(raw)}catch{throw new Error('Offline-Vormerkung beschädigt; bitte prüfen')}
 if(!stage||stage.owner!==owner||!['personal','personal_update','personal_delete','household','household_update','household_delete'].includes(stage.kind)||typeof stage.id!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(stage.id)||!(stage.householdId===null||typeof stage.householdId==='string')||typeof stage.createdAt!=='string')throw new Error('Offline-Vormerkung ungültig; bitte prüfen');
 const d=await db();
 const existing=await d.getFirstAsync('SELECT owner,kind,household_id FROM pending WHERE id=?',stage.id);
 if(existing){
  if(existing.owner!==owner||existing.kind!==stage.kind||existing.household_id!==stage.householdId)throw new Error('Offline-Vormerkung hat widersprüchliche Metadaten');
  // A crash may have happened after SQLite insertion but before SecureStore
  // finished. Do not clear the recovery marker until the protected payload
  // is present and matches the persisted request ID.
  await readPayload({id:stage.id,owner,payload:''});
 }else{
  // A stale staging marker must never resurrect an ID reserved for cleanup,
  // including an orphaned payload left by an interrupted manual rebase.
  const cleanup=await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',stage.id);
  if(cleanup){
   if(cleanup.owner!==owner)throw new Error('Offline-Vormerkung kollidiert mit fremder geschützter Bereinigung; Warteschlange unverändert');
   // Same-owner cleanup reservation takes precedence over stale staging.
   // No queue row exists, so the cleanup receipt owns the orphaned secret.
   // Clear only this owner's staging marker; normal cleanup will delete the
   // orphaned secret after recovery proceeds. Never resurrect the request.
   await SecureStore.deleteItemAsync(stagingKey(owner));
   return false;
  }
  const secret=await SecureStore.getItemAsync(secretKey(stage.id));
  if(!secret)throw new Error('Offline-Vormerkung unvollständig; bitte prüfen');
  await readPayload({id:stage.id,owner,payload:''});
  await d.runAsync("INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)",stage.id,owner,stage.kind,stage.householdId,'',stage.createdAt);
 }
 await SecureStore.deleteItemAsync(stagingKey(owner));
 return true;
}
export async function recoverStagedPending(owner){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{return await recoverStagedUnlocked(owner)}finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function enqueuePending(owner,kind,householdId,payload){
 // The check and reservation must be in the same synchronous turn.
 while(activeSyncs.has(owner)||activeReplacements.has(owner))await waitForOwner(owner);
 // No await between the final check and reservation.
 let finish;
 const gate=new Promise(resolve=>{finish=resolve});
 activeReplacements.add(owner);
 pendingWriteWaiters.set(owner,gate);
 let reservedId=null;
 try{
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload?.request_id||''))throw new Error('Ungültige Buchungskennung');
 reserveRequestWrite(payload.request_id);
 reservedId=payload.request_id;
 await recoverStagedUnlocked(owner);
 const d=await db();
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload.request_id||''))throw new Error('Ungültige Buchungskennung');
 const existing=await d.getFirstAsync('SELECT owner,kind,household_id FROM pending WHERE id=?',payload.request_id);
 if(existing){if(existing.owner!==owner||existing.kind!==kind||existing.household_id!==(householdId||null))throw new Error('Buchungskennung ist bereits anders zugeordnet');const stored=await readPayload({...existing,id:payload.request_id,payload:''});if(JSON.stringify(stored)!==JSON.stringify(payload))throw new Error('Buchungskennung wurde mit anderen Daten verwendet');return;}
 // A completed request can still have a durable SecureStore cleanup receipt.
 // Never reuse its global request ID: the protected payload may be an orphan
 // and a later recovery could otherwise confuse two distinct operations.
 if(await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',payload.request_id))throw new Error('Buchungskennung wartet auf geschützte Bereinigung; neue Kennung verwenden');
 const key=secretKey(payload.request_id);
 await SecureStore.setItemAsync(stagingKey(owner),JSON.stringify({owner,id:payload.request_id,kind,householdId:householdId||null,createdAt:new Date().toISOString()}));
 try{await SecureStore.setItemAsync(key,JSON.stringify(payload))}catch(e){await SecureStore.deleteItemAsync(stagingKey(owner)).catch(()=>{});throw e}
 try{
  await d.runAsync("INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)",payload.request_id,owner,kind,householdId||null,'',new Date().toISOString());
  await SecureStore.deleteItemAsync(stagingKey(owner));
 }catch(e){throw e} // Keep staging metadata for recovery after an ambiguous write.
 }finally{if(reservedId)releaseRequestWrite(reservedId);activeReplacements.delete(owner);pendingWriteWaiters.delete(owner);finish();notifyOwnerIdle(owner)}
}
// Rebase is a local queue edit, never a server write. Reject it while replay is active.
// The new secure payload is written before the metadata swap. A crash before the
// transaction leaves the old request intact; a crash after it leaves only the new one.
export async function replacePending(owner,oldId,kind,householdId,payload){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 let reservedId=null;
 try{
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload?.request_id||'')||payload.request_id===oldId)throw new Error('Ungültige neue Buchungskennung');
 reserveRequestWrite(payload.request_id);
 reservedId=payload.request_id;
 const d=await db();
 // Check dependent operations while holding the same owner lock as replay and enqueue.
 // UI-only validation is not sufficient: the queue may change while fetching a snapshot.
 assertSafeManualRebase(await listPending(owner),oldId);
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload.request_id||'')||payload.request_id===oldId)throw new Error('Ungültige neue Buchungskennung');
 const original=await d.getFirstAsync('SELECT * FROM pending WHERE id=? AND owner=?',oldId,owner);
 if(!original||original.kind!==kind||original.household_id!==(householdId||null))throw new Error('Ursprünglicher Auftrag nicht mehr vorhanden');
 const oldPayload=await readPayload(original);
 // A rebase may update the expected version, but must never silently redirect
 // an approved edit to another entry or turn it into a different operation.
 if(!['personal_update','household_update'].includes(kind)||!payload||typeof payload!=='object'||Array.isArray(payload)||
    typeof payload.entry_id!=='string'||payload.entry_id!==oldPayload.entry_id||
    !payload.changes||typeof payload.changes!=='object'||Array.isArray(payload.changes)||
    !Number.isSafeInteger(payload.changes.expected_version)||payload.changes.expected_version<1)
  throw new Error('Neuvormerkung darf Buchungsziel und Änderungstyp nicht verändern');
 assertSameRebasedChange(oldPayload,payload);
 if(await d.getFirstAsync('SELECT id FROM pending WHERE id=?',payload.request_id))throw new Error('Neue Buchungskennung bereits vergeben');
 if(await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',payload.request_id))throw new Error('Neue Buchungskennung wartet auf geschützte Bereinigung');
 // Persist a cleanup reservation BEFORE writing the new SecureStore payload.
 // If the app dies before SQLite commits the new row, recovery can safely
 // remove the orphan after verifying that no row owns this request ID.
 await d.runAsync('INSERT OR IGNORE INTO pending_secure_cleanup(request_id,owner) VALUES(?,?)',payload.request_id,owner);
 const reserved=await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',payload.request_id);
 if(!reserved||reserved.owner!==owner)throw new Error('Neue Buchungskennung ist anders zugeordnet');
 await SecureStore.setItemAsync(secretKey(payload.request_id),JSON.stringify(payload));
 // All pending metadata changes are atomic, including across app restarts.
 await d.withTransactionAsync(async()=>{
  const existing=await d.getFirstAsync('SELECT id,kind,household_id FROM pending WHERE id=? AND owner=?',oldId,owner);
  if(!existing||existing.kind!==kind||existing.household_id!==(householdId||null))throw new Error('Auftrag wurde zwischenzeitlich verändert');
  if(await d.getFirstAsync('SELECT id FROM pending WHERE id=?',payload.request_id))throw new Error('Neue Buchungskennung bereits vergeben');
  const newCleanup=await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',payload.request_id);
  if(!newCleanup||newCleanup.owner!==owner)throw new Error('Neue Buchungskennung hat fremden Bereinigungsauftrag');
  // Reserve durable cleanup for the OLD request before its SQLite row vanishes.
  // A failed SecureStore deletion must be recoverable just like receipt cleanup.
  await d.runAsync('INSERT OR IGNORE INTO pending_secure_cleanup(request_id,owner) VALUES(?,?)',oldId,owner);
  const cleanup=await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',oldId);
  if(!cleanup||cleanup.owner!==owner)throw new Error('Alter Bereinigungsauftrag gehört zu einem anderen Konto');
  await d.runAsync('INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)',payload.request_id,owner,kind,householdId||null,'',new Date(new Date(original.created_at).getTime()-1).toISOString());
  // New row is committed with its protected payload: clear its pre-write
  // cleanup reservation in the SAME SQLite transaction.
  await d.runAsync('DELETE FROM pending_secure_cleanup WHERE owner=? AND request_id=?',owner,payload.request_id);
  await d.runAsync('DELETE FROM pending WHERE owner=? AND id=?',owner,oldId);
  await d.runAsync('DELETE FROM pending_conflicts WHERE owner=? AND request_id=?',owner,oldId);
 });
 await recoverSecureCleanupUnlocked(owner);
 }finally{if(reservedId)releaseRequestWrite(reservedId);activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
// Metadata-only check for ambiguous post-commit manual rebase failures.
// Never require decoding unrelated protected queue payloads to establish
// whether the SQLite swap committed.
export async function inspectRebaseCommit(owner,oldId,newId){
 if(typeof owner!=='string'||!owner||typeof oldId!=='string'||typeof newId!=='string'||oldId===newId)
  throw new Error('Ungültige Rebase-Prüfung');
 const d=await db();
 const oldRow=await d.getFirstAsync('SELECT id FROM pending WHERE id=? AND owner=?',oldId,owner);
 const newRow=await d.getFirstAsync('SELECT id FROM pending WHERE id=? AND owner=?',newId,owner);
 return {committed:!!newRow&&!oldRow,oldPresent:!!oldRow,newPresent:!!newRow};
}
export async function listPending(owner,{readOnly=false}={}){const d=await db();const rows=await d.getAllAsync('SELECT * FROM pending WHERE owner=? ORDER BY created_at,id',owner);return Promise.all(rows.map(async r=>({...r,payload:await readPayload(r,{readOnly})})))}
// A durable, owner-bound cleanup receipt is written BEFORE removing the SQLite
// queue row. A crash between SQLite deletion and SecureStore cleanup is recoverable.
async function recoverSecureCleanupUnlocked(owner){
 const d=await db();
 const tasks=await d.getAllAsync('SELECT request_id FROM pending_secure_cleanup WHERE owner=?',owner);
 for(const task of tasks){
  // Never delete a protected payload while its queue row still exists, even if
  // the cleanup receipt was left behind by a crash before SQLite deletion.
  const active=await d.getFirstAsync('SELECT id FROM pending WHERE id=?',task.request_id);
  if(active)continue;
  await SecureStore.deleteItemAsync(secretKey(task.request_id));
  // A crash may occur after the queue row is removed but before its conflict
  // marker is deleted. Finish both metadata cleanups before releasing the
  // durable receipt; otherwise the UI can display a phantom conflict.
  await d.runAsync('DELETE FROM pending_conflicts WHERE owner=? AND request_id=?',owner,task.request_id);
  await d.runAsync('DELETE FROM pending_secure_cleanup WHERE owner=? AND request_id=?',owner,task.request_id);
 }
}
export async function removePending(owner,id){
 const d=await db();
 const existing=await d.getFirstAsync('SELECT id FROM pending WHERE id=? AND owner=?',id,owner);
 if(!existing)return;
 // Keep the cleanup receipt if any later step fails. It is scoped to the
 // original owner, so another account can never sweep this request.
 await d.runAsync('INSERT OR IGNORE INTO pending_secure_cleanup(request_id,owner) VALUES(?,?)',id,owner);
 // INSERT OR IGNORE must not silently accept a cleanup receipt owned by
 // another account: refuse to delete the queue row until ownership matches.
 const cleanup=await d.getFirstAsync('SELECT owner FROM pending_secure_cleanup WHERE request_id=?',id);
 if(!cleanup||cleanup.owner!==owner)throw new Error('Bereinigungsauftrag gehört zu einem anderen Konto; Warteschlange bleibt erhalten');
 await d.runAsync('DELETE FROM pending WHERE owner=? AND id=?',owner,id);
 await d.runAsync('DELETE FROM pending_conflicts WHERE owner=? AND request_id=?',owner,id);
 await recoverSecureCleanupUnlocked(owner);
}
// Metadata only: safe to display an offline count without decrypting financial payloads.
// Phase 2: atomic, read-only conflict review of the current outbox.
// Reserve the existing per-owner lock before any async SQLite/SecureStore access.
// This does not acknowledge, rebase, discard, or transmit any pending request.
export async function reviewPendingConflicts(owner,snapshot){
 if(typeof owner!=='string'||!owner.trim())throw new Error('Angemeldetes Konto fehlt');
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
  // A read-only review must not recover staging markers or alter SQLite/SecureStore.
  // An incomplete staged write means the visible queue may be incomplete: fail closed.
  if(await SecureStore.getItemAsync(stagingKey(owner)))throw new Error('Offline-Vormerkung muss zuerst wiederhergestellt werden; keine Prüfung möglich');
  const pending=await listPending(owner,{readOnly:true});
  const review=planPendingConflicts(snapshot,pending);
  // Do not expose decrypted payloads or personal transaction details to the UI.
  return {mode:review.mode,decisions:review.decisions,ready:review.ready,conflicts:review.conflicts,blocked:review.blocked,pending:pending.length};
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function countPending(owner){const d=await db();const row=await d.getFirstAsync('SELECT COUNT(*) AS total FROM pending WHERE owner=?',owner);return row?.total||0;}
export async function listSyncConflicts(owner){
 const d=await db();
 const rows=await d.getAllAsync('SELECT request_id,kind FROM pending_conflicts WHERE owner=?',owner);
 return rows.map(row=>({status:409,request_id:row.request_id,kind:row.kind,message:'Buchungskonflikt – bitte prüfen'}));
}
// Manual discard is destructive: refuse it while any replay or rebase may be using the same row.
// Reserve the per-account lock synchronously, before awaiting SQLite or SecureStore.
export async function discardPending(owner,id){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
  const d=await db();
  const existing=await d.getFirstAsync('SELECT id FROM pending WHERE id=? AND owner=?',id,owner);
  if(!existing)throw new Error('Der offene Auftrag ist nicht mehr vorhanden');
  await removePending(owner,id);
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function syncPending(owner,api){
 // Share an in-flight promise for the same account to avoid concurrent replay.
 if(activeSyncs.has(owner))return activeSyncs.get(owner);
 if(activeReplacements.has(owner))throw new Error('Bearbeitung der Warteschlange läuft. Bitte erneut synchronisieren.');
 const task=(async()=>{
  // Receipt recovery and replay share the same owner lock; neither can race a manual discard.
  try{await reconcileReceiptsUnlocked(owner,api)}catch(error){
   // A failed receipt check means we cannot safely decide which requests to replay.
   // Keep every remaining request intact and return a visible, structured failure.
   const remaining=await countPending(owner);
   return {sent:0,remaining,conflicts:await listSyncConflicts(owner),error:{status:error?.status||null,message:error?.message||'Bestätigungen nicht erreichbar',kind:'receipts',request_id:null}};
  }
  const pending=await listPending(owner);let sent=0;
  const conflicts=await listSyncConflicts(owner);
  if(pending.length){
   // Do not trust a previously cached membership: verify before replaying ANY write.
   // Keep every queued request intact if offline, unauthorized, or snapshot malformed.
   let snapshot;
   try{snapshot=await api.getSyncSnapshot()}catch(error){
    return {sent:0,remaining:pending.length,conflicts,error:{status:error?.status||null,kind:'access_preflight',request_id:null,message:'Haushaltsberechtigungen konnten nicht geprüft werden. Offline-Aufträge bleiben erhalten.'}};
   }
   const access=authorizePendingReplay(snapshot,pending);
   if(!access.allowed){
    return {sent:0,remaining:pending.length,conflicts,error:{status:access.reason==='household_access_missing'?403:null,kind:'access_preflight',request_id:null,message:access.reason==='household_access_missing'?'Haushaltszugriff entzogen. Offline-Aufträge bleiben unverändert und werden nicht übertragen.':'Autorisierter Haushalts-Snapshot ungültig. Offline-Aufträge bleiben erhalten.'}};
   }
  }
  const knownConflicts=new Set(conflicts.map(issue=>issue.request_id));
  const blockedEntries=new Set();
  // Record every queued mutation's original position. A later edit/delete of
  // the same entry must not replay automatically after an earlier write changes
  // its server version (even when that earlier write succeeded in this run).
  const seenMutations=new Set();
  // Never pre-block an entry because a LATER queued mutation is in conflict.
  // Only a conflict already encountered in queue order may block successors.
  for(const item of pending){
   const target=item.kind.startsWith('personal')?'personal:':'household:'+(item.household_id||'')+':';
   const entryKey=item.payload.entry_id?target+item.payload.entry_id:null;
   const mutation=['personal_update','personal_delete','household_update','household_delete'].includes(item.kind);
   if(mutation&&entryKey){
    if(seenMutations.has(entryKey)&&!knownConflicts.has(item.id)){
     await (await db()).runAsync('INSERT OR IGNORE INTO pending_conflicts(request_id,owner,kind) VALUES(?,?,?)',item.id,owner,item.kind);
     knownConflicts.add(item.id);
     conflicts.push({status:409,request_id:item.id,kind:item.kind,message:'Frühere Offline-Änderung derselben Buchung zuerst klären'});
    }
    seenMutations.add(entryKey);
   }
   if(blockReplayAtConflict(item,entryKey,knownConflicts,blockedEntries))continue;
   try{
    if(item.kind==='personal')await api.addPersonalEntry(item.payload);
    else if(item.kind==='household')await api.addHouseholdEntry(item.household_id,item.payload);
    else if(item.kind==='personal_update')await api.updatePersonalEntry(item.payload.entry_id,{...item.payload.changes,request_id:item.id});
    else if(item.kind==='household_update')await api.updateHouseholdEntry(item.household_id,item.payload.entry_id,{...item.payload.changes,request_id:item.id});
    else if(item.kind==='personal_delete')await api.queueDeletePersonalEntry(item.payload.entry_id,{expected_version:item.payload.expected_version,request_id:item.id});
    else if(item.kind==='household_delete')await api.queueDeleteHouseholdEntry(item.household_id,item.payload.entry_id,{expected_version:item.payload.expected_version,request_id:item.id});
    else throw new Error('Unbekannter Warteschlangentyp');
   }catch(error){
    const issue={status:error.status||null,request_id:item.id,kind:item.kind,message:error.message||'Übertragung fehlgeschlagen'};
    if(error.status===409){
     await (await db()).runAsync('INSERT OR IGNORE INTO pending_conflicts(request_id,owner,kind) VALUES(?,?,?)',item.id,owner,item.kind);
     knownConflicts.add(item.id);
     conflicts.push(issue);
     if(entryKey)blockedEntries.add(entryKey);
     // A stale version must not prevent unrelated entries from synchronizing.
     // Later operations on this same entry stay queued in original order.
     continue;
    }
    // Authentication, permission and network errors halt replay to avoid unsafe assumptions.
    return {sent,remaining:pending.length-sent,conflicts,error:issue};
   }
   await removePending(owner,item.id);sent++;
  }
  return {sent,remaining:pending.length-sent,conflicts,error:conflicts[0]||null};
 })();
 activeSyncs.set(owner,task);
 try{return await task}finally{activeSyncs.delete(owner);notifyOwnerIdle(owner)}
}

export async function reconcilePending(owner,personalEntries,householdEntriesById){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
 // Only acknowledge server entries carrying the same request_id.
 // Never infer a match from amount/date/merchant; those can legitimately repeat.
 const queued=await listPending(owner);
 let acknowledged=0;
 for(const item of queued){
  if(!['personal','household'].includes(item.kind))continue; // PATCH acknowledgements cannot be inferred from creation IDs.
  const serverEntries=item.kind==='personal'?personalEntries:householdEntriesById[item.household_id];
  if(!Array.isArray(serverEntries))continue;
  if(serverEntries.some(e=>e.request_id===item.id)){
   await removePending(owner,item.id);
   acknowledged++;
  }
 }
 return acknowledged;
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}

async function reconcileReceiptsUnlocked(owner,api){
 await recoverStagedUnlocked(owner);
 await recoverSecureCleanupUnlocked(owner);
 // Recover committed writes whose HTTP response was lost (including PATCH and DELETE).
 // Only the authenticated user's committed request IDs are acknowledged by the server.
 const pending=await listPending(owner);
 // Preserve dependency history BEFORE removing receipts. Otherwise an earlier
 // committed update disappears and its later stale update can replay on restart.
 const dependent=new Set(dependentMutationIds(pending));
 for(const item of pending){if(dependent.has(item.id)){
  await (await db()).runAsync('INSERT OR IGNORE INTO pending_conflicts(request_id,owner,kind) VALUES(?,?,?)',item.id,owner,item.kind);
 }}
 // Validate EVERY receipt batch before deleting any queued request. Otherwise a
 // malformed or unavailable later batch could partially acknowledge this owner.
 const confirmed=[];
 for(let offset=0;offset<pending.length;offset+=100){
  const batch=pending.slice(offset,offset+100);
  const receipt=await api.getSyncReceipts(batch.map(item=>item.id));
  if(!receipt||!Array.isArray(receipt.acknowledged))throw new Error('Ungültige Synchronisierungsbestätigung');
  // Reject malformed or foreign IDs before accepting this batch.
  const requested=new Set(batch.map(item=>item.id));
  const seen=new Set();
  for(const id of receipt.acknowledged){
   if(typeof id!=='string'||!requested.has(id)||seen.has(id))throw new Error('Unbekannte Synchronisierungsbestätigung');
   seen.add(id);
  }
  confirmed.push(...seen);
 }
 for(const id of confirmed)await removePending(owner,id);
 return confirmed.length;
}

// Explicit receipt recovery (e.g. session restore) uses the same per-account lock.
// It must never remove an item while replay, manual discard or rebase is in flight.
export async function reconcileReceipts(owner,api){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 const task=reconcileReceiptsUnlocked(owner,api);
 activeSyncs.set(owner,task);
 try{return await task}finally{activeSyncs.delete(owner);notifyOwnerIdle(owner)}
}
