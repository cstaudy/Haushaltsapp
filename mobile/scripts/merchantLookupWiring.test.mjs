import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const app=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../App.js'),'utf8');
const start=app.indexOf("useEffect(()=>{if(!ready)return;let live=true;getDb().then(db=>db.getAllAsync('SELECT * FROM merchants");
const end=app.indexOf('\nasync function addMerchant()',start);
const effect=app.slice(start,end);
test('merchant lookup ignores results from an outdated search',()=>{
 assert.ok(start>=0&&end>start);
 assert.match(effect,/\.then\(rows=>\{if\(live\)setMerchants\(rows\)\}\)/);
 assert.match(effect,/return\(\)=>\{live=false\}/);
 assert.match(effect,/\[ready,country,search\]/);
});
test('merchant lookup ignores errors from an outdated search',()=>{
 assert.match(effect,/\.catch\(e=>\{if\(live\)Alert\.alert\('Geschäfte',e\.message\)\}\)/);
 assert.doesNotMatch(effect,/\.catch\(e=>Alert\.alert\('Geschäfte',e\.message\)\)/);
});
