import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const app=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../App.js'),'utf8');
test('startup has an explicit retry function',()=>assert.match(app,/async function initializeApp\(\)/));
test('mount and retry button invoke same initializer',()=>{
 assert.match(app,/useEffect\(\(\)=>\{initializeApp\(\)\},\[\]\)/);
 assert.match(app,/onPress=\{initializeApp\}/);
});
test('startup errors become visible instead of only showing an alert',()=>{
 assert.match(app,/setStartupError\(e instanceof Error\?e\.message:String\(e\)\)/);
 assert.match(app,/Die App konnte nicht gestartet werden: \{startupError\}/);
});
test('retry control is disabled while startup is in progress',()=>{
 assert.match(app,/disabled=\{startupBusy\}/);
 assert.match(app,/setStartupBusy\(true\)/);
 assert.match(app,/setStartupBusy\(false\)/);
});
