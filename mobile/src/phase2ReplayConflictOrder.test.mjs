import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockReplayAtConflict} from './phase2ReplayConflictOrder.mjs';
const item=id=>({id});
test('later known conflict never blocks earlier valid predecessor',()=>{
 const known=new Set(['later']),blocked=new Set();
 assert.equal(blockReplayAtConflict(item('first'),'personal:entry',known,blocked),false);
 assert.equal(blocked.size,0);
 assert.equal(blockReplayAtConflict(item('later'),'personal:entry',known,blocked),true);
 assert.equal(blockReplayAtConflict(item('third'),'personal:entry',known,blocked),true);
});
test('earlier conflict blocks subsequent same-entry requests, not unrelated entries',()=>{
 const known=new Set(['first']),blocked=new Set();
 assert.equal(blockReplayAtConflict(item('first'),'household:h1:entry',known,blocked),true);
 assert.equal(blockReplayAtConflict(item('other-house'),'household:h2:entry',known,blocked),false);
 assert.equal(blockReplayAtConflict(item('other-entry'),'household:h1:other',known,blocked),false);
 assert.equal(blockReplayAtConflict(item('second'),'household:h1:entry',known,blocked),true);
});
test('known conflicts without entry targets do not block unrelated requests',()=>{
 const known=new Set(['creation']),blocked=new Set();
 assert.equal(blockReplayAtConflict(item('creation'),null,known,blocked),true);
 assert.equal(blockReplayAtConflict(item('next'),'personal:entry',known,blocked),false);
 assert.equal(blocked.size,0);
});
