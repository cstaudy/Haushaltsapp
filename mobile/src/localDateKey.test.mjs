import test from 'node:test';
import assert from 'node:assert/strict';
import {localDateKey} from './localDateKey.mjs';
test('formats local calendar date',()=>assert.equal(localDateKey(new Date(2026,10,21,12)),'2026-11-21'));
test('pads single digit month and day',()=>assert.equal(localDateKey(new Date(2027,0,2,12)),'2027-01-02'));
test('rejects invalid date',()=>assert.throws(()=>localDateKey(new Date(NaN)),/Ungültiges Datum/));
test('does not shift Vienna calendar day to UTC',()=>{
 const prior=process.env.TZ;try{process.env.TZ='Europe/Vienna';assert.equal(localDateKey(new Date('2026-11-21T23:30:00Z')),'2026-11-22');}
 finally{if(prior===undefined)delete process.env.TZ;else process.env.TZ=prior;}
});
test('does not shift New York calendar day to UTC',()=>{
 const prior=process.env.TZ;try{process.env.TZ='America/New_York';assert.equal(localDateKey(new Date('2026-11-22T01:30:00Z')),'2026-11-21');}
 finally{if(prior===undefined)delete process.env.TZ;else process.env.TZ=prior;}
});
