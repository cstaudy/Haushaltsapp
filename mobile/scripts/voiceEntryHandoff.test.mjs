import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const app=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../App.js'),'utf8');
const saveStart=app.indexOf('async function saveEntry()');
const saveEnd=app.indexOf('async function ',saveStart+1);
const save=app.slice(saveStart,saveEnd>saveStart?saveEnd:undefined);
const voiceStart=app.indexOf('<VoiceDraftPanel onQuery=');
const voiceEnd=app.indexOf('/>',voiceStart);
const handoff=app.slice(voiceStart,voiceEnd);
test('voice panel hands validated booking to existing form',()=>{
 assert.ok(voiceStart>=0,'voice panel must be connected');
 assert.match(handoff,/onConfirmed=\{booking=>/);
 assert.match(handoff,/setEntryType\(booking\.type\)/);
 assert.match(handoff,/setEntryDate\(booking\.bookedOn\)/);
 assert.match(handoff,/navigate\('entry'\)/);
});
test('voice handoff cannot write or select an account',()=>{
 assert.ok(voiceEnd>voiceStart,'voice panel tag must close');
 assert.match(handoff,/setEntryAccount\('none'\)/);
 assert.doesNotMatch(handoff,/saveExpense\(|saveIncome\(|saveEntry\(/);
});
test('unknown voice category never reuses old category',()=>{
 assert.match(handoff,/matchVoiceEntryCategory\(categories,booking\.category\)/);
 assert.match(handoff,/setCategory\(matched\.categoryId\)/);
});
test('manual save uses reviewed date for income and expense',()=>{
 assert.ok(saveStart>=0,'saveEntry must exist');
 assert.match(save,/date:entryDate,description,allocations:/);
 assert.match(save,/amountCents:cents,date:entryDate,description/);
 assert.doesNotMatch(save,/date:date\(\)/);
});
test('invalid date and missing expense category block save',()=>{
 assert.match(save,/validBookingDate\(entryDate\)/);
 assert.match(save,/Datum prüfen/);
 assert.match(save,/Kategorie prüfen/);
});
