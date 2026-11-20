import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assertSameRebasedChange} from './phase2RebasePayloadGuard.mjs';
const old={entry_id:'entry-a',changes:{expected_version:2,amount_cents:1050,booked_on:'2026-11-20'}};
test('rebase can update expected version without changing queued financial fields',()=>{
 assert.equal(assertSameRebasedChange(old,{entry_id:'entry-a',changes:{booked_on:'2026-11-20',amount_cents:1050,expected_version:3}}),true);
});
test('rebase rejects changed target, amount, date and removed fields',()=>{
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-b',changes:{...old.changes,expected_version:3}}),/Buchungsziel/);
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-a',changes:{...old.changes,amount_cents:999,expected_version:3}}),/Buchungsinhalt/);
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-a',changes:{...old.changes,booked_on:'2026-11-21',expected_version:3}}),/Buchungsinhalt/);
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-a',changes:{expected_version:3,amount_cents:1050}}),/Buchungsinhalt/);
});
test('rebase rejects invalid versions',()=>{
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-a',changes:{...old.changes,expected_version:0}}),/Version/);
 assert.throws(()=>assertSameRebasedChange(old,{entry_id:'entry-a',changes:{...old.changes,expected_version:1.5}}),/Version/);
});

test('nested change fields compare structurally regardless of object key order',()=>{
 const previous={entry_id:'entry-a',changes:{expected_version:2,metadata:{category:'Food',tags:['one','two']}}};
 const next={entry_id:'entry-a',changes:{metadata:{tags:['one','two'],category:'Food'},expected_version:3}};
 assert.equal(assertSameRebasedChange(previous,next),true);
 assert.throws(()=>assertSameRebasedChange(previous,{...next,changes:{...next.changes,metadata:{tags:['two','one'],category:'Food'}}}),/Buchungsinhalt/);
});
test('rebase rejects injected top-level metadata',()=>{
 const previous={request_id:'old-request',...old};
 const next={request_id:'new-request',...old,changes:{...old.changes,expected_version:3},extra:'unexpected'};
 assert.throws(()=>assertSameRebasedChange(previous,next),/Auftragsfelder/);
});
