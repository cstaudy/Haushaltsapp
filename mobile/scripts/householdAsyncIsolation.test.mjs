import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
test('merchant queries are keyed to household and invalidated by generation',()=>{
 const effect=slice('useEffect(()=>{if(!ready||!household)return;let live=true;','async function addMerchant()');
 assert.match(effect,/generation=\+\+merchantSearchGenerationRef\.current/);
 assert.match(effect,/generation===merchantSearchGenerationRef\.current/);
 assert.match(effect,/\[ready,household,country,search\]/);
 assert.match(effect,/setMerchants\(\[\]\)/);
});
test('switch invalidates merchant queries before household update',()=>{
 const reset=slice('function changeHousehold(next){','function navigate(next)');
 assert.ok(reset.indexOf('merchantSearchGenerationRef.current++')>=0);
 assert.ok(reset.indexOf('merchantSearchGenerationRef.current++')<reset.indexOf('setHousehold(next)'));
 assert.match(reset,/reportGenerationRef\.current\+\+/);
});
test('document open checks current generation before preview and sharing',()=>{
 const open=slice('async function openLocalDocument(item){','async function removeLocalDocument(');
 assert.match(open,/const selectionGeneration=reportGenerationRef\.current/);
 assert.match(open,/if\(!stillCurrent\(\)\)return/);
 assert.ok(open.indexOf('if(!stillCurrent())return')<open.indexOf('Sharing.shareAsync'));
 assert.ok(open.indexOf('if(!stillCurrent())return')<open.indexOf('setDocumentPreview({uri'));
 assert.match(open,/catch\(e\)\{if\(stillCurrent\(\)\)Alert\.alert/);
});
