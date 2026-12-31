// Development-only outbox. New payloads use OS-protected SecureStore; legacy plaintext rows are migrated on read.
// This does not encrypt the app's other SQLite databases or the backend.
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
let connection;
const activeSyncs=new Map();
const activeReplacements=new Set();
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
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const amountOk=value=>Number.isSafeInteger(value)&&value!==0&&Math.abs(value)<=100000000000;
const versionOk=value=>Number.isSafeInteger(value)&&value>=1;
const dateOk=value=>{
 if(typeof value!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00Z');
 return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
};
const optionalTextOk=(value,max)=>value===undefined||value===null||(typeof value==='string'&&value.length<=max);
const BACKUP_KINDS=new Set(['personal','personal_update','personal_delete','household','household_update','household_delete']);
const STAGE_KEY=(owner,id)=>`pending_restore_${encodeURIComponent(owner)}_${id}`;
const stableJson=value=>JSON.stringify(value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableValue(value[key])])):Array.isArray(value)?value.map(stableValue):value);
const stableValue=value=>value&&typeof value==='object'?(Array.isArray(value)?value.map(stableValue):Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableValue(value[key])]))):value;
function validateBackupPayload(row,payload){
 validatePayload(row,payload);
 const allowed=row.kind==='personal'||row.kind==='household'?new Set(['request_id','amount_cents','booked_on','merchant','category','visibility','notes','entry_id']):row.kind.endsWith('_update')?new Set(['request_id','entry_id','changes']):new Set(['request_id','entry_id','expected_version']);
 if(Object.keys(payload).some(key=>!allowed.has(key))||Object.keys(payload).some(key=>/(?:token|password|secret|credential|authorization|cookie)/i.test(key)))invalidPayload();
 if(row.kind.endsWith('_update')){
  const changesAllowed=new Set(['expected_version','amount_cents','booked_on','merchant','category','visibility','notes']);
  if(Object.keys(payload.changes).some(key=>!changesAllowed.has(key)||/(?:token|password|secret|credential|authorization|cookie)/i.test(key)))invalidPayload();
 }
 return payload;
}
function validateBackupBundle(owner,bundle){
 if(typeof owner!=='string'||!owner||!isObject(bundle)||bundle.version!==1||bundle.owner!==owner||!Array.isArray(bundle.entries)||!Array.isArray(bundle.conflicts)||bundle.entries.length>10000||bundle.conflicts.length>10000)throw new Error('Offline-Sicherung ist ungültig oder gehört zu einem anderen Konto');
 const seen=new Set();
 for(const item of bundle.entries){
  if(!isObject(item)||Object.keys(item).some(key=>!['id','kind','householdId','createdAt','payload'].includes(key))||typeof item.id!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(item.id)||!BACKUP_KINDS.has(item.kind)||!(item.householdId===null||typeof item.householdId==='string')||typeof item.createdAt!=='string'||!Number.isFinite(Date.parse(item.createdAt))||seen.has(item.id))throw new Error('Offline-Sicherung enthält einen ungültigen oder doppelten Auftrag');
  const row={id:item.id,owner,kind:item.kind,household_id:item.householdId,payload:''};
  validateBackupPayload(row,item.payload);
  seen.add(item.id);
 }
 const conflicts=new Set();
 for(const issue of bundle.conflicts){
  if(!isObject(issue)||Object.keys(issue).some(key=>!['request_id','kind'].includes(key))||typeof issue.request_id!=='string'||!BACKUP_KINDS.has(issue.kind)||conflicts.has(issue.request_id))throw new Error('Offline-Sicherung enthält einen ungültigen Konflikt');
  const item=bundle.entries.find(entry=>entry.id===issue.request_id);
  if(!item||item.kind!==issue.kind)throw new Error('Offline-Konflikt verweist auf keinen passenden Auftrag');
  conflicts.add(issue.request_id);
 }
 return {entries:bundle.entries,conflicts};
}
function invalidPayload(){throw new Error('Offline-Buchung strukturell ungültig; Warteschlange nicht verändert')}
function validatePayload(row,payload){
 if(!isObject(row)||typeof row.kind!=='string'||!isObject(payload)||payload.request_id!==row.id)invalidPayload();
 const shared=row.kind.startsWith('household');
 if(shared&&typeof row.household_id!=='string')invalidPayload();
 if(!shared&&row.household_id!==null&&row.household_id!==undefined)invalidPayload();
 if(row.kind==='personal'||row.kind==='household'){
  // Keep the queue compatible with old development rows that only carried
  // the request ID and amount. When fields are present, validate them before
  // a replay; the backend remains authoritative for required creation fields.
  if(payload.amount_cents!==undefined&&!amountOk(payload.amount_cents)||
   (payload.booked_on!==undefined&&!dateOk(payload.booked_on))||
   (row.kind==='household'&&payload.visibility!==undefined&&!['shared','private_shared_funds'].includes(payload.visibility))||
   !optionalTextOk(payload.merchant,120)||!optionalTextOk(payload.category,80)||
   (row.kind==='household'&&!optionalTextOk(payload.notes,1000)))invalidPayload();
  return;
 }
 if(['personal_update','household_update'].includes(row.kind)){
  const changes=payload.changes;
  if(typeof payload.entry_id!=='string'||!payload.entry_id||!isObject(changes)||!versionOk(changes.expected_version)||
   (Object.hasOwn(changes,'amount_cents')&&!amountOk(changes.amount_cents))||
   (Object.hasOwn(changes,'booked_on')&&!dateOk(changes.booked_on))||
   (Object.hasOwn(changes,'merchant')&&!optionalTextOk(changes.merchant,120))||
   (Object.hasOwn(changes,'category')&&!optionalTextOk(changes.category,80))||
   (row.kind==='household_update'&&Object.hasOwn(changes,'visibility')&&!['shared','private_shared_funds'].includes(changes.visibility))||
   (row.kind==='household_update'&&Object.hasOwn(changes,'notes')&&!optionalTextOk(changes.notes,1000))||
   (row.kind==='personal_update'&&(Object.hasOwn(changes,'visibility')||Object.hasOwn(changes,'notes'))))invalidPayload();
  return;
 }
 if(['personal_delete','household_delete'].includes(row.kind)){
  if(typeof payload.entry_id!=='string'||!payload.entry_id||!versionOk(payload.expected_version))invalidPayload();
  return;
 }
 invalidPayload();
}
async function readPayload(row){
 const key=secretKey(row.id);
 let secret=await SecureStore.getItemAsync(key);
 if(!secret&&row.payload){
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
 validatePayload(row,payload);
 return payload;
}
async function db(){
  if(!connection){connection=(async()=>{if(typeof window!=='undefined'){const safari=await import('./safariIndexedDbSqlite');const testOnly=window.__HAUSHALTSAPP_SQLITE_BACKEND_TEST__==='indexeddb';if(testOnly||await safari.shouldUseSafariIndexedDbSqlite())return safari.openSafariIndexedDbSqlite('haushaltsapp_pending_dev.db',{testOnly})}return SQLite.openDatabaseAsync('haushaltsapp_pending_dev.db')})().then(async d=>{
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending(id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, household_id TEXT, payload TEXT NOT NULL, created_at TEXT NOT NULL)');
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending_conflicts(request_id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL)');
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending_backup_stage(request_id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, household_id TEXT, created_at TEXT NOT NULL, payload_key TEXT NOT NULL, conflict_kind TEXT)');
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending_restore_gate(owner TEXT PRIMARY KEY, restore_id TEXT NOT NULL, created_at TEXT NOT NULL)');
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
 }else{
  const secret=await SecureStore.getItemAsync(secretKey(stage.id));
  if(!secret)throw new Error('Offline-Vormerkung unvollständig; bitte prüfen');
  await readPayload({id:stage.id,owner,kind:stage.kind,household_id:stage.householdId,payload:''});
  await d.runAsync("INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)",stage.id,owner,stage.kind,stage.householdId,'',stage.createdAt);
 }
 await SecureStore.deleteItemAsync(stagingKey(owner));
 return true;
}
export async function recoverStagedPending(owner){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{const ordinary=await recoverStagedUnlocked(owner);const restored=await recoverPendingBackupUnlocked(owner);return ordinary||restored>0}finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function enqueuePending(owner,kind,householdId,payload){
 // The check and reservation must be in the same synchronous turn.
 while(activeSyncs.has(owner)||activeReplacements.has(owner))await waitForOwner(owner);
 // No await between the final check and reservation.
 let finish;
 const gate=new Promise(resolve=>{finish=resolve});
 activeReplacements.add(owner);
 pendingWriteWaiters.set(owner,gate);
 try{
 await recoverStagedUnlocked(owner);
 await recoverPendingBackupUnlocked(owner);
 const d=await db();
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload.request_id||''))throw new Error('Ungültige Buchungskennung');
 const existing=await d.getFirstAsync('SELECT owner,kind,household_id FROM pending WHERE id=?',payload.request_id);
 if(existing){if(existing.owner!==owner||existing.kind!==kind||existing.household_id!==(householdId||null))throw new Error('Buchungskennung ist bereits anders zugeordnet');const stored=await readPayload({...existing,id:payload.request_id,payload:''});if(JSON.stringify(stored)!==JSON.stringify(payload))throw new Error('Buchungskennung wurde mit anderen Daten verwendet');return;}
 const key=secretKey(payload.request_id);
 await SecureStore.setItemAsync(stagingKey(owner),JSON.stringify({owner,id:payload.request_id,kind,householdId:householdId||null,createdAt:new Date().toISOString()}));
 try{await SecureStore.setItemAsync(key,JSON.stringify(payload))}catch(e){await SecureStore.deleteItemAsync(stagingKey(owner)).catch(()=>{});throw e}
 try{
  await d.runAsync("INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)",payload.request_id,owner,kind,householdId||null,'',new Date().toISOString());
  await SecureStore.deleteItemAsync(stagingKey(owner));
 }catch(e){throw e} // Keep staging metadata for recovery after an ambiguous write.
 }finally{activeReplacements.delete(owner);pendingWriteWaiters.delete(owner);finish();notifyOwnerIdle(owner)}
}
// Rebase is a local queue edit, never a server write. Reject it while replay is active.
// The new secure payload is written before the metadata swap. A crash before the
// transaction leaves the old request intact; a crash after it leaves only the new one.
export async function replacePending(owner,oldId,kind,householdId,payload){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
 if(await pendingRestoreGateUnlocked(owner))throw restoreInProgressError();
 await recoverStagedUnlocked(owner);
 await recoverPendingBackupUnlocked(owner);
 const d=await db();
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(payload.request_id||'')||payload.request_id===oldId)throw new Error('Ungültige neue Buchungskennung');
 const original=await d.getFirstAsync('SELECT * FROM pending WHERE id=? AND owner=?',oldId,owner);
 if(!original||original.kind!==kind||original.household_id!==(householdId||null))throw new Error('Ursprünglicher Auftrag nicht mehr vorhanden');
 if(await d.getFirstAsync('SELECT id FROM pending WHERE id=?',payload.request_id))throw new Error('Neue Buchungskennung bereits vergeben');
 await SecureStore.setItemAsync(secretKey(payload.request_id),JSON.stringify(payload));
 // All pending metadata changes are atomic, including across app restarts.
 await d.withTransactionAsync(async()=>{
  const existing=await d.getFirstAsync('SELECT id,kind,household_id FROM pending WHERE id=? AND owner=?',oldId,owner);
  if(!existing||existing.kind!==kind||existing.household_id!==(householdId||null))throw new Error('Auftrag wurde zwischenzeitlich verändert');
  if(await d.getFirstAsync('SELECT id FROM pending WHERE id=?',payload.request_id))throw new Error('Neue Buchungskennung bereits vergeben');
  await d.runAsync('INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)',payload.request_id,owner,kind,householdId||null,'',new Date(new Date(original.created_at).getTime()-1).toISOString());
  await d.runAsync('DELETE FROM pending WHERE owner=? AND id=?',owner,oldId);
  await d.runAsync('DELETE FROM pending_conflicts WHERE owner=? AND request_id=?',owner,oldId);
 });
 await SecureStore.deleteItemAsync(secretKey(oldId)).catch(()=>{});
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
async function listPendingUnlocked(owner){const d=await db();const rows=await d.getAllAsync('SELECT * FROM pending WHERE owner=? ORDER BY created_at,id',owner);return Promise.all(rows.map(async r=>({...r,payload:await readPayload(r)})))}
export async function listPending(owner){
 // Preserve responsive read access during replay. Recovery reserves the queue
 // only when it is idle; active writers already run recovery before mutation.
 if(activeSyncs.has(owner)||activeReplacements.has(owner))return listPendingUnlocked(owner);
 activeReplacements.add(owner);
 try{await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);return await listPendingUnlocked(owner)}finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function removePending(owner,id){const d=await db();const result=await d.runAsync('DELETE FROM pending WHERE owner=? AND id=?',owner,id);await d.runAsync('DELETE FROM pending_conflicts WHERE owner=? AND request_id=?',owner,id);if(result.changes)await SecureStore.deleteItemAsync(secretKey(id)).catch(()=>{});}
// Metadata only: safe to display an offline count without decrypting financial payloads.
async function countPendingUnlocked(owner){const d=await db();const row=await d.getFirstAsync('SELECT COUNT(*) AS total FROM pending WHERE owner=?',owner);return row?.total||0;}
export async function countPending(owner){return countPendingUnlocked(owner)}
async function listSyncConflictsUnlocked(owner){
 const d=await db();
 const rows=await d.getAllAsync('SELECT request_id,kind FROM pending_conflicts WHERE owner=?',owner);
 return rows.map(row=>({status:409,request_id:row.request_id,kind:row.kind,message:'Buchungskonflikt – bitte prüfen'}));
}
export async function listSyncConflicts(owner){return listSyncConflictsUnlocked(owner)}
async function recoverPendingBackupUnlocked(owner){
 const d=await db();
 const stages=await d.getAllAsync('SELECT request_id,owner,kind,household_id,created_at,payload_key,conflict_kind FROM pending_backup_stage WHERE owner=? ORDER BY created_at,request_id',owner);
 for(const stage of stages){
  if(stage.owner!==owner||stage.payload_key!==STAGE_KEY(owner,stage.request_id))throw new Error('Offline-Wiederherstellungsvormerkung ungültig; Warteschlange bleibt erhalten');
  const raw=await SecureStore.getItemAsync(stage.payload_key);
  if(!raw)throw new Error('Offline-Wiederherstellung unterbrochen; bitte erneut wiederherstellen');
  let payload;try{payload=JSON.parse(raw)}catch{throw new Error('Offline-Wiederherstellung beschädigt; Warteschlange bleibt erhalten')}
  const row={id:stage.request_id,owner,kind:stage.kind,household_id:stage.household_id,payload:''};
  validateBackupPayload(row,payload);
  const existing=await d.getFirstAsync('SELECT * FROM pending WHERE id=?',stage.request_id);
  if(existing){
   if(existing.owner!==owner||existing.kind!==stage.kind||existing.household_id!==stage.household_id)throw new Error('Offline-Wiederherstellung kollidiert mit einem anderen Auftrag');
   if(stableJson(validateBackupPayload(existing,await readPayload(existing)))!==stableJson(payload))throw new Error('Offline-Wiederherstellung enthält eine abweichende Buchung mit gleicher Kennung');
  }
  const stored=await SecureStore.getItemAsync(secretKey(stage.request_id));
  if(stored){let current;try{current=JSON.parse(stored)}catch{throw new Error('Geschützter Offline-Auftrag beschädigt; Warteschlange bleibt erhalten')};if(stableJson(validateBackupPayload(row,current))!==stableJson(payload))throw new Error('Geschützter Offline-Auftrag hat abweichende Daten; Warteschlange bleibt erhalten')}
  else await SecureStore.setItemAsync(secretKey(stage.request_id),raw);
  await d.withTransactionAsync(async()=>{
   const current=await d.getFirstAsync('SELECT id,owner,kind,household_id FROM pending WHERE id=?',stage.request_id);
   if(current){if(current.owner!==owner||current.kind!==stage.kind||current.household_id!==stage.household_id)throw new Error('Offline-Wiederherstellung kollidiert mit einem anderen Auftrag')}
   else await d.runAsync("INSERT INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)",stage.request_id,owner,stage.kind,stage.household_id,'',stage.created_at);
   if(stage.conflict_kind)await d.runAsync('INSERT OR IGNORE INTO pending_conflicts(request_id,owner,kind) VALUES(?,?,?)',stage.request_id,owner,stage.conflict_kind);
   await d.runAsync('DELETE FROM pending_backup_stage WHERE owner=? AND request_id=?',owner,stage.request_id);
  });
  await SecureStore.deleteItemAsync(stage.payload_key);
 }
 return stages.length;
}
async function pendingRestoreGateUnlocked(owner){const d=await db();return d.getFirstAsync('SELECT owner,restore_id,created_at FROM pending_restore_gate WHERE owner=?',owner)}
function restoreInProgressError(){const error=new Error('Synchronisierung ist während der Haushaltswiederherstellung angehalten');error.status=409;error.kind='restore';return error}
export async function beginPendingRestore(owner,restoreId){
 if(typeof owner!=='string'||!owner||typeof restoreId!=='string'||!/^[A-Za-z0-9._:-]{1,256}$/.test(restoreId))throw new Error('Wiederherstellungskennung ungültig');
 await waitForOwner(owner);activeReplacements.add(owner);
 try{
  await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);
  const d=await db();
  await d.withTransactionAsync(async()=>{
   const existing=await d.getFirstAsync('SELECT restore_id FROM pending_restore_gate WHERE owner=?',owner);
   if(existing&&existing.restore_id!==restoreId)throw new Error('Andere Haushaltswiederherstellung hält die Synchronisierung an');
   if(!existing)await d.runAsync('INSERT INTO pending_restore_gate(owner,restore_id,created_at) VALUES(?,?,?)',owner,restoreId,new Date().toISOString());
  });
  return {blocked:true,restoreId};
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function completePendingRestore(owner,restoreId){
 if(typeof owner!=='string'||!owner||typeof restoreId!=='string'||!restoreId)throw new Error('Wiederherstellungskennung ungültig');
 await waitForOwner(owner);activeReplacements.add(owner);
 try{
  const d=await db(),gate=await pendingRestoreGateUnlocked(owner);
  if(!gate)return {released:false};
  if(gate.restore_id!==restoreId)throw new Error('Andere Haushaltswiederherstellung hält die Synchronisierung an');
  await d.withTransactionAsync(async()=>{await d.runAsync('DELETE FROM pending_restore_gate WHERE owner=? AND restore_id=?',owner,restoreId)});
  return {released:true};
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function hasPendingRestoreGate(owner){return Boolean(await pendingRestoreGateUnlocked(owner))}
export async function exportPendingBackup(owner){
 if(typeof owner!=='string'||!owner)throw new Error('Kontoinhaber für Offline-Sicherung fehlt');
 await waitForOwner(owner);activeReplacements.add(owner);
 try{
  if(await pendingRestoreGateUnlocked(owner))throw restoreInProgressError();
  await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);
  const pending=await listPendingUnlocked(owner);
  const entries=pending.map(item=>({id:item.id,kind:item.kind,householdId:item.household_id??null,createdAt:item.created_at,payload:validateBackupPayload(item,item.payload)}));
  const conflicts=(await listSyncConflictsUnlocked(owner)).map(item=>({request_id:item.request_id,kind:item.kind}));
  return {version:1,owner,entries,conflicts};
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
export async function previewPendingBackup(owner,bundle){
 const {entries,conflicts}=validateBackupBundle(owner,bundle);
 return {entries:entries.length,conflicts:conflicts.size};
}
export async function mergePendingBackup(owner,bundle){
 await waitForOwner(owner);activeReplacements.add(owner);
 try{
  await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);
  const {entries,conflicts}=validateBackupBundle(owner,bundle);
  const d=await db();
  const existing=(await listPendingUnlocked(owner));
  const byId=new Map(existing.map(item=>[item.id,item]));
  const toStage=[],temporaryKeys=[];let alreadyPresent=0,stageMetadataCommitted=false;
  try{
  for(const item of entries){
   const local=byId.get(item.id);
   if(local){
    if(local.kind!==item.kind||local.household_id!==item.householdId||stableJson(validateBackupPayload(local,local.payload))!==stableJson(item.payload))throw new Error('Offline-Sicherung kollidiert mit einer abweichenden lokalen Buchung');
    const marked=conflicts.has(item.id);
    const currentConflict=await d.getFirstAsync('SELECT request_id,kind FROM pending_conflicts WHERE owner=? AND request_id=?',owner,item.id);
    if(currentConflict&&currentConflict.kind!==item.kind)throw new Error('Lokaler Offline-Konflikt hat einen widersprüchlichen Auftragstyp');
    if(!marked||currentConflict){alreadyPresent++;continue}
   }
   const foreign=await d.getFirstAsync('SELECT owner FROM pending WHERE id=?',item.id);
   if(foreign&&foreign.owner!==owner)throw new Error('Offline-Sicherung verweist auf eine andere lokale Benutzerkennung');
   const key=STAGE_KEY(owner,item.id),raw=JSON.stringify(item.payload),stageRaw=await SecureStore.getItemAsync(key);
   if(stageRaw&&stableJson(JSON.parse(stageRaw))!==stableJson(item.payload))throw new Error('Unterbrochene Offline-Wiederherstellung enthält abweichende Daten');
   if(!stageRaw){await SecureStore.setItemAsync(key,raw);temporaryKeys.push(key)}
   toStage.push({id:item.id,kind:item.kind,householdId:item.householdId,createdAt:local?.created_at||item.createdAt,payloadKey:key,conflictKind:conflicts.has(item.id)?item.kind:null});
   if(local)alreadyPresent++;
  }
  if(toStage.length){
   await d.withTransactionAsync(async()=>{
    for(const item of toStage)await d.runAsync('INSERT INTO pending_backup_stage(request_id,owner,kind,household_id,created_at,payload_key,conflict_kind) VALUES(?,?,?,?,?,?,?)',item.id,owner,item.kind,item.householdId,item.createdAt,item.payloadKey,item.conflictKind);
   });
   stageMetadataCommitted=true;
   await recoverPendingBackupUnlocked(owner);
  }
  }catch(error){
   let durable=stageMetadataCommitted;
   if(!durable)try{for(const item of toStage){const row=await d.getFirstAsync('SELECT payload_key FROM pending_backup_stage WHERE owner=? AND request_id=?',owner,item.id);if(row?.payload_key===item.payloadKey){durable=true;break}}}catch{durable=true}
   if(!durable)for(const key of temporaryKeys)await SecureStore.deleteItemAsync(key).catch(()=>{});
   throw error
  }
  const restoredConflicts=(await listSyncConflictsUnlocked(owner)).length;
  return {added:toStage.filter(item=>!byId.has(item.id)).length,alreadyPresent,conflicts:restoredConflicts};
 }finally{activeReplacements.delete(owner);notifyOwnerIdle(owner)}
}
// Manual discard is destructive: refuse it while any replay or rebase may be using the same row.
// Reserve the per-account lock synchronously, before awaiting SQLite or SecureStore.
export async function discardPending(owner,id){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
  if(await pendingRestoreGateUnlocked(owner))throw restoreInProgressError();
  await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);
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
   if(error?.kind==='restore')return {sent:0,remaining:await countPendingUnlocked(owner),conflicts:await listSyncConflictsUnlocked(owner),error:{status:409,message:error.message,kind:'restore',request_id:null}};
   // A failed receipt check means we cannot safely decide which requests to replay.
   // Keep every remaining request intact and return a visible, structured failure.
   const remaining=await countPendingUnlocked(owner);
   return {sent:0,remaining,conflicts:await listSyncConflictsUnlocked(owner),error:{status:error?.status||null,message:error?.message||'Bestätigungen nicht erreichbar',kind:'receipts',request_id:null}};
  }
  const pending=await listPendingUnlocked(owner);let sent=0;
  const conflicts=await listSyncConflictsUnlocked(owner);
  const knownConflicts=new Set(conflicts.map(issue=>issue.request_id));
  const blockedEntries=new Set();
  for(const item of pending){if(knownConflicts.has(item.id)&&item.payload.entry_id){
   const prefix=item.kind.startsWith('personal')?'personal:':'household:'+(item.household_id||'')+':';
   blockedEntries.add(prefix+item.payload.entry_id);
  }}
  for(const item of pending){
   const target=item.kind.startsWith('personal')?'personal:':'household:'+(item.household_id||'')+':';
   const entryKey=item.payload.entry_id?target+item.payload.entry_id:null;
   if(knownConflicts.has(item.id)||(entryKey&&blockedEntries.has(entryKey)))continue;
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
 try{return await task}finally{activeSyncs.delete(owner)}
}

export async function reconcilePending(owner,personalEntries,householdEntriesById){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 activeReplacements.add(owner);
 try{
 if(await pendingRestoreGateUnlocked(owner))throw restoreInProgressError();
 // Only acknowledge server entries carrying the same request_id.
 // Never infer a match from amount/date/merchant; those can legitimately repeat.
 await recoverStagedUnlocked(owner);await recoverPendingBackupUnlocked(owner);
 const queued=await listPendingUnlocked(owner);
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
 if(await pendingRestoreGateUnlocked(owner))throw restoreInProgressError();
 await recoverStagedUnlocked(owner);
 await recoverPendingBackupUnlocked(owner);
 // Recover committed writes whose HTTP response was lost (including PATCH and DELETE).
 // Only the authenticated user's committed request IDs are acknowledged by the server.
 const pending=await listPendingUnlocked(owner);
 let acknowledged=0;
 for(let offset=0;offset<pending.length;offset+=100){
  const batch=pending.slice(offset,offset+100);
  const receipt=await api.getSyncReceipts(batch.map(item=>item.id));
  if(!receipt||!Array.isArray(receipt.acknowledged))throw new Error('Ungültige Synchronisierungsbestätigung');
  // Validate the entire response before removing anything. A malformed later ID
  // must not partially acknowledge a batch or hide an unconfirmed write.
  const requested=new Set(batch.map(item=>item.id));
  const seen=new Set();
  for(const id of receipt.acknowledged){
   if(typeof id!=='string'||!requested.has(id)||seen.has(id))throw new Error('Unbekannte Synchronisierungsbestätigung');
   seen.add(id);
  }
  for(const id of seen){await removePending(owner,id);acknowledged++}
 }
 return acknowledged;
}

// Explicit receipt recovery (e.g. session restore) uses the same per-account lock.
// It must never remove an item while replay, manual discard or rebase is in flight.
export async function reconcileReceipts(owner,api){
 if(activeSyncs.has(owner)||activeReplacements.has(owner))throw new Error('Synchronisierung oder Bearbeitung läuft. Bitte danach erneut versuchen.');
 const task=reconcileReceiptsUnlocked(owner,api);
 activeSyncs.set(owner,task);
 try{return await task}finally{activeSyncs.delete(owner)}
}
