import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareReceiptOcrDraft as parse,confirmReceiptOcrDraft as confirm,guardReceiptOcrDraftTotalConfidence as guardConfidence,selectCorroboratedReceiptCropTotal,shouldPreferReceiptOcrRetry,suppressReceiptOcrDraftAmount} from './receiptOcrDraft.mjs';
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
test('corrects the common Lidl OCR confusion without changing other merchant names',()=>{
 assert.equal(parse('Lid!\n30.11.2026\nEndbetrag 12,34',opts).merchant,'Lidl');
 assert.equal(parse('BILLA\n30.11.2026\nEndbetrag 12,34',opts).merchant,'BILLA');
});
test('rejects missing or conflicting total but accepts repeated identical totals',()=>{
 for(const t of ['TESTMARKT\n12.11.2026\nBrot 4,90 EUR','TESTMARKT\n12.11.2026\nGesamt 24,90 EUR\nSumme 25,90 EUR'])
  assert.equal(parse(t,opts).reason,'ambiguous_total');
 assert.equal(parse('TESTMARKT\n12.11.2026\nGesamt 24,90 EUR\nSumme 24,90 EUR',opts).amountCents,2490);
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

test('handles Austrian receipt labels, thousand separators and payment lines',()=>{
 const receipts=[
  'SPAR\nKaufdatum: 30.11.2026\nBrot 2,49\nPfand 0,25\nZwischensumme 1.234,50\nMWST 20% 12,34\nGesamtbetrag 1.234,75 EUR\nKarte 1.234,75',
  'BILLA\n30/11/2026\nRabatt -1,00\nSumme 18.90 EUR\nBezahlt mit Karte 20,00\nRückgeld 1,10',
  'HOFER\nDatum 2026-11-30\nArtikel 4.99\nZahlbetrag 4.99',
  'Lidl\n30-11-26\nEndbetrag 999,99\nGegeben 1.000,00\nRückgeld 0,01',
  'dm\nBelegdatum 30.11.2026\nGesamt 7,05 EUR\nBar 10,00\nRückgeld 2,95'
 ];
 assert.deepEqual(receipts.map(value=>parse(value,opts).amountCents),[123475,1890,499,99999,705]);
 assert.deepEqual(receipts.map(value=>parse(value,opts).bookedOn),['2026-11-30','2026-11-30','2026-11-30','2026-11-30','2026-11-30']);
});

test('keeps partial recognition editable and never invents missing fields',()=>{
 const partial=parse('SPAR\nGesamt 12,50 EUR',opts);
 assert.equal(partial.ok,true);
 assert.equal(partial.amountCents,1250);
 assert.equal(partial.bookedOn,null);
 assert.equal(partial.merchant,'SPAR');
 assert.ok(partial.missingFields.includes('date'));
 const confirmed=confirm(partial,{confirmed:true,currentHouseholdId:1});
 assert.equal(confirmed.ok,true);
 assert.equal(confirmed.bookedOn,null);
 assert.equal(confirmed.writePerformed,false);
});

test('does not mistake a date printed on the total line for the receipt amount',()=>{
 const draft=parse('SPAR\nGesamt 30.11.2026 24,90 EUR\nKaufdatum 30.11.2026',opts);
 assert.equal(draft.amountCents,2490);
 assert.equal(draft.bookedOn,'2026-11-30');
});

test('does not infer an amount from a date-only total line',()=>{
 const draft=parse('BILLA\nGesamtbetrag vom 30.11.2026',opts);
 assert.equal(draft.amountCents,null);
 assert.equal(draft.reason,'ambiguous_total');
});

test('accepts explicit whole-euro totals and Austrian grouped whole-euro totals',()=>{
 const whole=parse('BILLA\n30.11.2026\nZu zahlen 24 EUR',opts);
 const grouped=parse('HOFER\n30.11.2026\nGesamtbetrag 1.234 EUR',opts);
 assert.equal(whole.amountCents,2400);
 assert.equal(grouped.amountCents,123400);
});

test('does not select subtotal, VAT, deposit, discount or change as final total',()=>{
 const draft=parse('HOFER\n30.11.2026\nZwischensumme 50,00\nRabatt 5,00\nPfand 0,25\nUSt 8,29\nZu zahlen 45,25\nGegeben 50,00\nRückgeld 4,75',opts);
 assert.equal(draft.amountCents,4525);
});

test('requires manual entry when the OCR confidence of a parsed total is low',()=>{
 const draft=guardConfidence(parse(text,opts),87);
 assert.equal(draft.amountCents,null);
 assert.equal(draft.reason,'low_confidence_total');
 assert.equal(draft.ocrTotalConfidence,87);
 assert.ok(draft.missingFields.includes('amount'));
 assert.match(draft.warnings.join(' '),/manuell eingeben/);
 assert.equal(confirm(draft,{confirmed:true,currentHouseholdId:1}).amountCents,null);
});
test('keeps a high confidence total editable and leaves missing confidence explicitly unknown',()=>{
 const high=guardConfidence(parse(text,opts),96);
 const unknown=guardConfidence(parse(text,opts),null);
 assert.equal(high.amountCents,2490);
 assert.equal(high.ocrTotalConfidence,96);
 assert.equal(unknown.amountCents,2490);
 assert.equal(unknown.ocrTotalConfidence,null);
});

test('prefers only a materially stronger corroborating OCR retry',()=>{
 const draft=parse(text,opts);
 assert.equal(shouldPreferReceiptOcrRetry(draft,93,draft,98),true);
 assert.equal(shouldPreferReceiptOcrRetry(draft,96,draft,98),false);
 assert.equal(shouldPreferReceiptOcrRetry(draft,93,{...draft,amountCents:2500},99),false);
 assert.equal(shouldPreferReceiptOcrRetry(draft,null,draft,99),false);
});

test('suppresses an OCR amount when two passes disagree and leaves it editable',()=>{
 const draft=suppressReceiptOcrDraftAmount(parse(text,opts),'Erkennungen widersprechen sich.');
 assert.equal(draft.amountCents,null);
 assert.equal(draft.reason,'conflicting_total');
 assert.ok(draft.missingFields.includes('amount'));
 assert.match(draft.warnings.join(' '),/widersprechen/);
 assert.equal(confirm(draft,{confirmed:true,currentHouseholdId:1}).amountCents,null);
});

test('requires two agreeing high-confidence receipt crops and rejects trusted conflicts',()=>{
 assert.deepEqual(selectCorroboratedReceiptCropTotal([{amountCents:12920,confidence:96},{amountCents:12920,confidence:92}]),{amountCents:12920,confidence:92});
 assert.equal(selectCorroboratedReceiptCropTotal([{amountCents:3356,confidence:96},{amountCents:3356,confidence:88}]),null);
 assert.equal(selectCorroboratedReceiptCropTotal([{amountCents:3356,confidence:96},{amountCents:3356,confidence:92}],[356]),null);
 assert.equal(selectCorroboratedReceiptCropTotal([{amountCents:2478,confidence:89},{amountCents:2478,confidence:88}]),null);
});
