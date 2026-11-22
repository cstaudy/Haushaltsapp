import test from 'node:test';
import assert from 'node:assert/strict';
import {readExpoReceiptInventory} from './backupExpoReadAdapter.mjs';
test('Expo bridge refuses unverifiable symlink state',async()=>{const fs={getInfoAsync:async()=>({exists:true,size:2}),readAsStringAsync:async()=> 'AQI='};await assert.rejects(readExpoReceiptInventory({fileSystem:fs,receiptsRoot:'file:///receipts/',relativePaths:['7/a']}),/Symlinks/)});
test('Expo bridge reads only inside approved receipt root',async()=>{const calls=[];const fs={symlinkSafeRead:true,getInfoAsync:async p=>{calls.push(['info',p]);return {exists:true,size:2}},readAsStringAsync:async p=>{calls.push(['read',p]);return 'AQI='}};const r=await readExpoReceiptInventory({fileSystem:fs,receiptsRoot:'file:///receipts/',relativePaths:['7/a']});assert.equal(r[0].size,2);assert.deepEqual([...r[0].bytes],[1,2]);assert.deepEqual(calls,[['info','file:///receipts/7/a'],['read','file:///receipts/7/a']])});

