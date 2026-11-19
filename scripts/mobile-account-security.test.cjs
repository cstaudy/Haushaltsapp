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
