import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assertSafeManualRebase} from './phase2ManualRebaseGuard.mjs';
const item=(id,kind,entry,household='h1')=>({id,kind,household_id:kind.startsWith('household')?household:null,payload:{request_id:id,entry_id:entry}});
test('manual rebase allowed only for independent update',()=>{
 const queue=[item('one','personal_update','entry-a'),item('two','household_update','entry-a','h1'),item('three','household_update','entry-a','h2')];
 assert.equal(assertSafeManualRebase(queue,'one'),true);
 assert.equal(assertSafeManualRebase(queue,'two'),true);
 assert.equal(assertSafeManualRebase(queue,'three'),true);
});
test('manual rebase refuses preceding or following dependent edits and deletes',()=>{
 const queue=[item('one','personal_update','entry-a'),item('two','personal_delete','entry-a'),item('three','personal_update','entry-b')];
 assert.throws(()=>assertSafeManualRebase(queue,'one'),/Weitere Offline-Änderung/);
 assert.throws(()=>assertSafeManualRebase(queue,'two'),/Frühere Offline-Änderung/);
 assert.equal(assertSafeManualRebase(queue,'three'),true);
 assert.throws(()=>assertSafeManualRebase(queue,'missing'),/nicht mehr vorhanden/);
});
test('manual rebase rejects creation and malformed queue',()=>{
 assert.throws(()=>assertSafeManualRebase([item('one','personal','entry-a')],'one'),/Nur Änderungen/);
 assert.throws(()=>assertSafeManualRebase(null,'one'),/ungültig/);
});

test('manual rebase fails closed on malformed or duplicate queue rows',()=>{
 const good=item('one','personal_update','entry-a');
 const bad=[
  [good,{...item('two','personal_update','entry-b'),payload:{entry_id:'entry-b'}}],
  [good,{...item('two','personal_update','entry-b'),payload:{request_id:'two'}}],
  [good,{...item('two','household_update','entry-b'),household_id:null}],
  [good,{...item('two','personal_update','entry-b'),kind:'unknown_update'}],
  [good,{...good}],
  [good,null]
 ];
 for(const queue of bad)assert.throws(()=>assertSafeManualRebase(queue,'one'),/ungültige oder doppelte/);
});
