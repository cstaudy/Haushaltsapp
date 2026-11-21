import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
const panel=readFileSync(new URL('./VoiceDraftPanel.jsx',import.meta.url),'utf8');
test('voice preview is reachable from More menu',()=>{
 assert.match(app,/\['voice-preview','[^']+','Spracheingabe ausprobieren'/);
 assert.match(app,/subPages=\[[^\]]*'voice-preview'/);
 assert.match(app,/page==='voice-preview'[\s\S]*?<VoiceDraftPanel\s*\/>/);
});
test('preview has no booking callback or automatic persistence in App',()=>{
 assert.match(app,/page==='voice-preview'[\s\S]*?<VoiceDraftPanel\s*\/>/);
 assert.doesNotMatch(panel,/\b(?:saveExpense|saveIncome|saveAccountLinkedBooking|getDb|fetch)\s*\(/);
 assert.match(panel,/typeof onConfirmed!=='function'/);
});
test('the preview explicitly tells users no data will be saved',()=>{
 assert.match(app,/Es werden keine Buchungen gespeichert/);
 assert.match(panel,/Speichern ist noch nicht angeschlossen/);
});

test('preview action explicitly says it does not save without a callback',()=>{
 assert.match(panel,/typeof onConfirmed==='function'\?'Geprüften Vorschlag übergeben':'Vorschlag prüfen \(ohne Speichern\)'/);
});

test('voice preview caps input length to the parser limit',()=>{
 assert.match(panel,/multiline maxLength=\{500\} value=\{transcript\}/);
});
test('editing corrected booking fields clears old validation feedback',()=>{
 for(const [field,setter] of [['amount','setAmount'],['date','setDate'],['category','setCategory']]){
  assert.ok(panel.includes(`value={${field}} onChangeText={value=>{${setter}(value);setMessage('');}}`),`${field} must clear stale feedback`);
 }
});
