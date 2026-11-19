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
 assert.match(app,/snapshot\.snapshot_version!==1/);
 assert.match(app,/if\(selectedRef\.current&&!allowed\.has\(selectedRef\.current\)\)/);
 assert.match(app,/selectedRef\.current=null;setSelected\(null\);setEntries\(\[\]\);setMembers\(\[\]\)/);
 assert.match(app,/reconcilePending\(userId,snapshot\.personal_entries,byHousehold\)/);
 assert.match(api,/getSyncSnapshot:.*'\/sync\/snapshot'/);
 assert.doesNotMatch(app,/async function reload\(\)\{\s*const \[householdList,privateList\]/);
});

test('mobile does not silently retry version conflicts on foreground',()=>{
 assert.match(app,/if\(silent&&blockedConflict\.current===userId\)return/);
 assert.match(app,/blockedConflict\.current=result\.error\?\.status===409\?userId:null/);
 assert.match(app,/if\(result\.error\?\.status!==401&&result\.error\?\.status!==403\)await reload\(\)/);
 assert.match(app,/blockedConflict\.current=null/);
 assert.match(app,/Buchungskonflikt prüfen\. Änderungen nicht automatisch verwerfen/);
});

test('conflict review compares current authorized server data without overwriting',()=>{
 assert.match(app,/async function inspectConflict\(item\)/);
 assert.match(app,/const snapshot=await api\.getSyncSnapshot\(\)/);
 assert.match(app,/setConflictReview\(\{requestId:item\.id,kind:item\.kind,current,local:item\.payload\}\)/);
 assert.match(app,/Mit aktuellem Serverstand vergleichen/);
 assert.match(app,/Prüfung schließen – Auftrag behalten/);
 assert.match(app,/Kein Zugriff auf diesen Haushalt\. Der Auftrag bleibt erhalten/);
 assert.match(app,/Buchung verwerfen\?/);
 assert.match(app,/await removePending\(userId,item\.id\)/);
 assert.doesNotMatch(app,/async function inspectConflict\(item\)[\s\S]*?async function discardConflict\(item\)[\s\S]*?async function submitOrQueue[\s\S]*?api\.updateHouseholdEntry/);
});
