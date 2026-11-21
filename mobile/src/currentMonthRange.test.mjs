import test from 'node:test';
import assert from 'node:assert/strict';
import {currentMonthRange} from './currentMonthRange.mjs';
test('November month range',()=>assert.deepEqual(currentMonthRange(new Date(2026,10,21,12)),{start:'2026-11-01',end:'2026-11-30'}));
test('leap-year February',()=>assert.deepEqual(currentMonthRange(new Date(2028,1,29,23)),{start:'2028-02-01',end:'2028-02-29'}));
test('ordinary February',()=>assert.deepEqual(currentMonthRange(new Date(2027,1,1,0)),{start:'2027-02-01',end:'2027-02-28'}));
test('December year boundary',()=>assert.deepEqual(currentMonthRange(new Date(2026,11,31,23)),{start:'2026-12-01',end:'2026-12-31'}));
test('invalid date is rejected',()=>assert.throws(()=>currentMonthRange(new Date(NaN)),/Ungültiges Datum/));
