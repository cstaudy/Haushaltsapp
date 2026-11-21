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
 assert.match(app,/setPeriod\('custom'\);navigate\('analysis'\)/);
});
test('query action does not save bookings',()=>{
 const segment=app.slice(app.indexOf('<VoiceDraftPanel onQuery='),app.indexOf(' onConfirmed={booking=>',app.indexOf('<VoiceDraftPanel onQuery=')));
 assert.doesNotMatch(segment,/saveEntry\(|saveExpense\(|saveIncome\(/);
});
