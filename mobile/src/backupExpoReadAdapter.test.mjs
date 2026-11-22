import test from 'node:test';
import assert from 'node:assert/strict';
import {readExpoReceiptInventory} from './backupExpoReadAdapter.mjs';
test('Expo bridge reads metadata and base64 bytes without write APIs',async()=>{const calls=[];const fs={getInfoAsync:async p=>{calls.push(['info',p]);return {exists:true,size:2}},readAsStringAsync:async p=>{calls.push(['read',p]);return 'AQI='}};const r=await readExpoReceiptInventory({fileSystem:fs,relativePaths:['7/a']});assert.equal(r[0].size,2);assert.deepEqual([...r[0].bytes],[1,2]);assert.deepEqual(calls,[['info','7/a'],['read','7/a']])});

