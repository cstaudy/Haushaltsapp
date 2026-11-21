import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const app=readFileSync(resolve(root,'App.js'),'utf8');
const panel=readFileSync(resolve(root,'src/VoiceDraftPanel.jsx'),'utf8');
test('query preview offers an explicit navigation button',()=>{
 assert.match(panel,/typeof onQuery==='function'/);
 assert.match(panel,/onPress=\{\(\)=>onQuery\(draft\)\}/);
});
test('host validates month query before setting analysis dates',()=>{
 assert.match(app,/const range=voiceQueryRange\(query\);if\(!range\)return/);
 assert.match(app,/setCustomStart\(range\.start\)/);
 assert.match(app,/setCustomEnd\(range\.end\)/);
 assert.match(app,/setAppliedStart\(range\.start\)/);
 assert.match(app,/setAppliedEnd\(range\.end\)/);
 assert.match(app,/setVoiceQueryMetric\(range\.metric\);setPeriod\('custom'\);navigate\('analysis'\)/);
});
test('query action does not save bookings',()=>{
 const segment=app.slice(app.indexOf('<VoiceDraftPanel onQuery='),app.indexOf(' onConfirmed={booking=>',app.indexOf('<VoiceDraftPanel onQuery=')));
 assert.doesNotMatch(segment,/saveEntry\(|saveExpense\(|saveIncome\(/);
});

test('spoken metric is described without claiming to filter the analysis',()=>{
 assert.match(app,/Sprachabfrage: \{voiceQueryMetric==='income'/);
 assert.match(app,/Die übrigen Kennzahlen bleiben sichtbar/);
 assert.match(app,/onPress=\{\(\)=>setVoiceQueryMetric\(null\)\}/);
});

test('manually applying a different custom range clears spoken metric focus',()=>{
 assert.match(app,/setAppliedStart\(customStart\);setAppliedEnd\(customEnd\);setVoiceQueryMetric\(null\)/);
});

test('spoken metric total is shown only when the matching report has loaded',()=>{
 assert.match(app,/report\?\.householdId===household&&report\?\.start===appliedStart&&report\?\.end===nextCalendarDay\(appliedEnd\)/);
 assert.match(app,/eur\(voiceQueryMetric==='income'\?income:expense\)/);
 assert.match(app,/Auswertung wird geladen/);
});

test('recognized month query gives correct connected guidance',()=>{
 assert.match(panel,/Monatsabfrage erkannt\. Über „Monat in meiner Analyse anzeigen“/);
 assert.doesNotMatch(panel,/Monatsabfrage erkannt\. Die Auswertung ist noch nicht verbunden\./);
});

test('late reports from previous household or period cannot replace current report',()=>{
 assert.match(app,/const reportGeneration=\+\+reportGenerationRef\.current/);
 assert.match(app,/if\(reportGeneration===reportGenerationRef\.current\)setReport\(\{\.\.\.loadedReport,householdId:household\}\)/);
 assert.match(app,/reportGenerationRef\.current\+\+;[\s\S]*?setReport\(null\);[\s\S]*?setHousehold\(next\)/);
});
