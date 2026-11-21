import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareReceiptOcrDraft as parse,confirmReceiptOcrDraft as confirm} from './receiptOcrDraft.mjs';
const text='TESTMARKT\n12.11.2026\nBrot 4,90 EUR\nObst 20,00 EUR\nGesamt 24,90 EUR';
const opts={householdId:1,source:'photo'};
test('extracts synthetic merchant, date and final total without booking',()=>{
 const draft=parse(text,opts);
 assert.equal(draft.ok,true);
 assert.equal(draft.merchant,'TESTMARKT');
 assert.equal(draft.bookedOn,'2026-11-12');
 assert.equal(draft.amountCents,2490);
 assert.equal(draft.readOnly,true);
 assert.ok(Object.isFrozen(draft));
});
test('rejects ambiguous or missing total',()=>{
 for(const t of ['TESTMARKT\n12.11.2026\nBrot 4,90 EUR','TESTMARKT\n12.11.2026\nGesamt 24,90 EUR\nSumme 24,90 EUR','TESTMARKT\n12.11.2026\nGesamt 24,90 EUR\nSumme 25,90 EUR'])
  assert.equal(parse(t,opts).reason,'ambiguous_total');
});
test('rejects ambiguous or impossible dates',()=>{
 for(const t of ['TESTMARKT\n31.02.2026\nGesamt 24,90 EUR','TESTMARKT\n12.11.2026\n13.11.2026\nGesamt 24,90 EUR'])
  assert.equal(parse(t,opts).reason,'ambiguous_date');
});
test('rejects invalid household, source, empty and excessive OCR input',()=>{
 assert.equal(parse(text,{householdId:0}).reason,'invalid_household');
 assert.equal(parse(text,{householdId:1,source:'remote'}).reason,'invalid_source');
 assert.equal(parse('',opts).reason,'invalid_ocr_text');
 assert.equal(parse('x'.repeat(12001),opts).reason,'invalid_ocr_text');
});
test('requires confirmation and same household; never writes a booking',()=>{
 const draft=parse(text,opts);
 assert.equal(confirm(draft,{confirmed:false,currentHouseholdId:1}).reason,'confirmation_required');
 assert.equal(confirm(draft,{confirmed:true,currentHouseholdId:2}).reason,'household_changed');
 const result=confirm(draft,{confirmed:true,currentHouseholdId:1});
 assert.equal(result.ok,true);
 assert.equal(result.writePerformed,false);
 assert.equal(result.amountCents,2490);
});
test('rejects manipulated drafts and invalid amounts',()=>{
 const draft=parse(text,opts);
 for(const d of [{...draft,amountCents:-1},{...draft,bookedOn:'2026-02-31'},{...draft,readOnly:false}])
  assert.equal(confirm(d,{confirmed:true,currentHouseholdId:1}).ok,false);
});
