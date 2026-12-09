'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../mobile/src/SharedHouseholds.js'),'utf8');
const api=fs.readFileSync(path.join(__dirname,'../mobile/src/householdApi.js'),'utf8');

test('mobile account security requires confirmation for global logout and password rotation',()=>{
 assert.match(app,/Kontosicherheit · Testbetrieb/);
 assert.match(app,/Passwort ändern und überall abmelden/);
 assert.match(app,/Alle Geräte abmelden/);
 assert.match(app,/Alert\.alert\('Alle Sitzungen beenden\?'/);
 assert.match(app,/Alert\.alert\('Passwort ändern\?'/);
 assert.match(app,/await api\.changePassword\(oldPassword,newPassword\)/);
 assert.match(app,/await api\.logoutAllDevices\(\)/);
 assert.match(app,/await clearAccountSession\(\)/);
});
test('mobile client exposes protected endpoints without writing passwords to local storage',()=>{
 assert.match(api,/logoutAllDevices:.*'\/auth\/logout-all'/);
 assert.match(api,/changePassword:.*'\/auth\/change-password'/);
 assert.doesNotMatch(app,/SecureStore\.setItemAsync\([^\n]*(?:oldPassword|newPassword)/);
 assert.match(app,/Offline ausstehende Buchungen bleiben lokal gespeichert/);
});

test('mobile refresh uses authorized snapshot and clears revoked household data',()=>{
 assert.match(app,/const snapshot=await api\.getSyncSnapshot\(\)/);
 assert.match(app,/snapshot\.snapshot_version<1/);
 assert.match(app,/if\(selectedRef\.current&&!allowed\.has\(selectedRef\.current\)\)/);
 assert.match(app,/selectedRef\.current=null;setSelected\(null\);setEntries\(\[\]\);setMembers\(\[\]\)/);
 assert.match(app,/reconcilePending\(userId,snapshot\.personal_entries,byHousehold\)/);
 assert.match(app,/setConflictReview\(review=>review\?\.householdId&&!allowed\.has\(review\.householdId\)\?null:review\)/);
 const reload=app.slice(app.indexOf('async function reload('),app.indexOf('async function synchronize('));
 assert.match(reload,/Object\.hasOwn\(byHousehold,group\.household_id\)/);
 assert.match(api,/getSyncSnapshot:.*'\/sync\/snapshot'/);
 assert.doesNotMatch(app,/async function reload\(\)\{\s*const \[householdList,privateList\]/);
});

test('mobile does not silently retry version conflicts on foreground',()=>{
 assert.doesNotMatch(app,/if\(silent&&blockedConflict\.current===userId\)return/);
 assert.match(app,/setSyncConflicts\(result\.conflicts\|\|\[\]\)/);
 assert.match(app,/blockedConflict\.current=result\.error\?\.status===409\?userId:null/);
 assert.match(app,/if\(result\.error\?\.status!==401&&result\.error\?\.status!==403\)await reload\(\)/);
 assert.match(app,/blockedConflict\.current=null/);
 assert.match(app,/Buchungskonflikt prüfen\. Änderungen nicht automatisch verwerfen/);
});

test('conflict review compares current authorized server data without overwriting',()=>{
 assert.match(app,/async function inspectConflict\(item\)/);
 assert.match(app,/const snapshot=await api\.getSyncSnapshot\(\)/);
 assert.match(app,/setConflictReview\(\{requestId:item\.id,kind:item\.kind,householdId:item\.household_id\|\|null,current,local:item\.payload\}\)/);
 assert.match(app,/Mit aktuellem Serverstand vergleichen/);
 assert.match(app,/Prüfung schließen – Auftrag behalten/);
 assert.match(app,/Kein Zugriff auf diesen Haushalt\. Der Auftrag bleibt erhalten/);
 assert.match(app,/Buchung verwerfen\?/);
 assert.match(app,/await discardPending\(userId,item\.id\)/);
 assert.doesNotMatch(app,/async function inspectConflict\(item\)[\s\S]*?async function discardConflict\(item\)[\s\S]*?async function submitOrQueue[\s\S]*?api\.updateHouseholdEntry/);
});

test('explicit conflict rebase rechecks version and stages replacement before removing old request',()=>{
 const begin=app.indexOf('async function applyReviewedConflict()');
 const end=app.indexOf('async function discardConflict(item)',begin);
 assert.ok(begin>=0&&end>begin);
 const code=app.slice(begin,end);
 assert.match(code,/const snapshot=await api\.getSyncSnapshot\(\)/);
 assert.match(code,/current\.version!==review\.current\.version/);
 assert.match(code,/expected_version:current\.version/);
 assert.match(code,/request_id:Crypto\.randomUUID\(\)/);
 assert.match(code,/await replacePending\(userId,original\.id,original\.kind,original\.household_id,next\)/);
 assert.doesNotMatch(code,/await enqueuePending\(/);
 assert.doesNotMatch(code,/await api\.update(?:Personal|Household)Entry/);
 assert.match(code,/blockedConflict\.current=null/);
 assert.match(app,/Eigene Änderung bewusst neu vormerken/);
 assert.match(app,/Änderung neu vormerken\?/);
 assert.match(code,/Private Details dürfen nicht übernommen werden/);
});

test('mobile recovers committed offline mutations before retrying the outbox',()=>{
 const pending=fs.readFileSync(path.join(__dirname,'../mobile/src/pendingSync.js'),'utf8');
 assert.match(api,/getSyncReceipts:.*'\/sync\/receipts'/);
 assert.match(pending,/export async function reconcileReceipts\(owner,api\)/);
 assert.match(pending,/await api\.getSyncReceipts\(batch\.map\(item=>item\.id\)\)/);
 assert.match(pending,/if\(typeof id!=='string'\|\|!requested\.has\(id\)\|\|seen\.has\(id\)\)/);
 assert.match(pending,/await removePending\(owner,id\)/);
 const sync=app.slice(app.indexOf('async function synchronize('),app.indexOf('useEffect(()=>{\n if(!token'));
 assert.doesNotMatch(sync,/await reconcileReceipts\(userId,api\)/);
 assert.match(sync,/await syncPending\(userId,api\)/);
 const submit=app.slice(app.indexOf('async function submitOrQueue('),app.indexOf('async function addPersonal('));
 assert.doesNotMatch(submit,/await reconcileReceipts\(userId,api\)/);
 assert.match(submit,/await syncPending\(userId,api\)/);
 assert.match(pending,/await reconcileReceiptsUnlocked\(owner,api\)/);
});

test('restored mobile session validates the complete snapshot before showing financial data',()=>{
 const restore=app.slice(app.indexOf('useEffect(()=>{let mounted=true;'),app.indexOf('async function perform(action)'));
 assert.match(restore,/const snapshot=await restoredApi\.getSyncSnapshot\(\)/);
 assert.match(restore,/assertSnapshot\(snapshot\)/);
 assert.match(restore,/snapshot\.households\.some\(h=>!Object\.hasOwn\(byHousehold,h\.id\)\)/);
 assert.match(restore,/await reconcileReceipts\(identity\.id,restoredApi\)/);
 assert.match(restore,/catch\(e\)\{if\(e\?\.status===401\|\|e\?\.status===403\)throw e/);
 assert.match(restore,/let receiptIssue=null/);
 assert.match(restore,/setSyncIssue\(receiptIssue\);setUserId\(identity\.id\);setToken\(saved\)/);
 assert.ok(restore.indexOf('catch(e){if(e?.status===401||e?.status===403)throw e')<restore.indexOf('await reconcilePending('));
 assert.match(restore,/await reconcilePending\(identity\.id,snapshot\.personal_entries,byHousehold\)/);
 assert.ok(restore.indexOf('await reconcileReceipts(')<restore.indexOf('setToken(saved)'));
 assert.ok(restore.indexOf('setHouseholds(snapshot.households)')<restore.indexOf('setToken(saved)'));
 assert.doesNotMatch(restore,/restoredApi\.listPersonalEntries\(\)/);
});
test('failed queue operation is identified and no other account inbox is retained on logout',()=>{
 const pending=fs.readFileSync(path.join(__dirname,'../mobile/src/pendingSync.js'),'utf8');
 assert.match(pending,/request_id:item\.id/);
 assert.match(pending,/kind:item\.kind/);
 assert.match(app,/syncIssue\?\.request_id===item\.id/);
 assert.match(app,/syncConflicts\.find\(issue=>issue\.request_id===item\.id\)/);
 const clear=app.slice(app.indexOf('async function clearAccountSession()'),app.indexOf('async function refreshPending('));
 assert.match(clear,/setIncomingInvites\(\[\]\)/);
 assert.match(clear,/setInviteEmail\(''\)/);
 assert.match(clear,/setEmail\(''\)/);
 assert.match(clear,/setSetupCode\(''\)/);
});

test('offline start exposes only account-scoped queue count and no cached household data',()=>{
 assert.match(app,/const LAST_VERIFIED_OWNER_KEY=/);
 assert.match(app,/await SecureStore\.setItemAsync\(LAST_VERIFIED_OWNER_KEY,String\(identity\.id\)\)/);
 assert.match(app,/await SecureStore\.setItemAsync\(LAST_VERIFIED_OWNER_KEY,String\(r\.user\.id\)\)/);
 assert.match(app,/setOfflineQueueCount\(await countPending\(lastOwner\)\)/);
 assert.match(app,/keine Buchungsdetails oder Haushaltsdaten ohne erneute Serverprüfung/);
 assert.match(app,/await SecureStore\.deleteItemAsync\(LAST_VERIFIED_OWNER_KEY\)/);
 assert.match(app,/if\(e\?\.status===401\|\|e\?\.status===403\)\{await SecureStore\.deleteItemAsync\(SESSION_KEY\)/);
 assert.doesNotMatch(app,/setHouseholds\(.*cached/i);
});
test('conflict markers are restored on restart and queue refresh',()=>{
 const pending=fs.readFileSync(path.join(__dirname,'../mobile/src/pendingSync.js'),'utf8');
 assert.match(pending,/CREATE TABLE IF NOT EXISTS pending_conflicts/);
 assert.match(pending,/export async function listSyncConflicts\(owner\)/);
 assert.match(pending,/knownConflicts\.has\(item\.id\)/);
 assert.match(app,/const restoredConflicts=await listSyncConflicts\(identity\.id\)/);
 assert.match(app,/setSyncConflicts\(restoredConflicts\)/);
 assert.match(app,/const conflicts=await listSyncConflicts\(id\)/);
});

test('interrupted offline staging shows a safe recovery warning without disclosing amounts',()=>{
 const app=fs.readFileSync(path.join(__dirname,'../mobile/src/SharedHouseholds.js'),'utf8');
 assert.match(app,/setRecoveryIssue\(result\.error\?\.kind==='receipts'/);
 assert.match(app,/Wiederherstellung prüfen:/);
 assert.match(app,/Bitte keine App-Daten löschen oder die App neu installieren/);
 assert.match(app,/try\{await refreshPending\(\)\}catch\(e\)\{setRecoveryIssue/);
 assert.doesNotMatch(app,/Wiederherstellung prüfen: \{JSON\.stringify/);
});

test('mobile retries only idempotent reads after transport interruption',()=>{
 assert.match(api,/const retryDelays = method === 'GET' \? \[0, 250, 750\] : \[0\]/);
 assert.match(api,/if \(lastError\.status \|\| attempt === retryDelays\.length - 1\) throw lastError/);
 assert.match(api,/mutations remain single-shot/);
});
