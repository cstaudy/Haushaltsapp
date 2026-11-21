import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isCurrentStorageAudit as current} from './phase3StorageAuditGeneration.mjs';
test('only matching household and generation can publish a report',()=>{
 assert.equal(current({startedGeneration:2,currentGeneration:2,startedHousehold:1,currentHousehold:1}),true);
 assert.equal(current({startedGeneration:2,currentGeneration:3,startedHousehold:1,currentHousehold:1}),false);
 assert.equal(current({startedGeneration:2,currentGeneration:2,startedHousehold:1,currentHousehold:2}),false);
});
test('A to B to A invalidates a stale report even if household matches again',()=>{
 assert.equal(current({startedGeneration:5,currentGeneration:7,startedHousehold:1,currentHousehold:1}),false);
});
test('missing or malformed audit identity cannot publish',()=>{
 for(const args of [{},{startedGeneration:-1,currentGeneration:-1,startedHousehold:1,currentHousehold:1},{startedGeneration:1,currentGeneration:1,startedHousehold:null,currentHousehold:null}])assert.equal(current(args),false);
});

test('demo household selection invalidates in-flight storage audit through shared switch',()=>{
 const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
 const demo=app.match(/async function startDemo\(\)\{[\s\S]*?\}\s*catch\(e\)/)?.[0];
 assert.ok(demo,'demo selection handler exists');
 assert.match(demo,/changeHousehold\(demoId\)/);
 assert.doesNotMatch(demo,/setHousehold\(demoId\)/);
});

test('household setter is not bypassed outside initialization and central switch',()=>{
 const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
 const directCalls=[...app.matchAll(/\bsetHousehold\s*\(/g)];
 // Initialization before ready is the only direct setter outside changeHousehold.
 assert.equal(directCalls.length,2,'unexpected direct household setter bypasses audit invalidation');
 assert.match(app,/function changeHousehold\(next\)\{[\s\S]*?storageAuditGenerationRef\.current\+\+;[\s\S]*?setHousehold\(next\)/);
});
