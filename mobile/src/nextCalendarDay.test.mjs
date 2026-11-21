import test from 'node:test';
import assert from 'node:assert/strict';
import {nextCalendarDay} from './nextCalendarDay.mjs';
test('ordinary day',()=>assert.equal(nextCalendarDay('2026-11-21'),'2026-11-22'));
test('month boundary',()=>assert.equal(nextCalendarDay('2026-11-30'),'2026-12-01'));
test('year boundary',()=>assert.equal(nextCalendarDay('2026-12-31'),'2027-01-01'));
test('leap year',()=>assert.equal(nextCalendarDay('2028-02-29'),'2028-03-01'));
test('non-leap February',()=>assert.equal(nextCalendarDay('2027-02-28'),'2027-03-01'));
test('invalid dates rejected',()=>{for(const x of ['2027-02-29','2026-04-31','2026-13-01','0000-01-01',null])assert.throws(()=>nextCalendarDay(x));});
