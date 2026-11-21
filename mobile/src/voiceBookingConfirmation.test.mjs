import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVoiceIntent} from './voiceIntent.mjs';
import {validateVoiceBookingDraft,prepareConfirmedVoiceBooking} from './voiceBookingConfirmation.mjs';
const now=new Date(2026,10,21,12);
const draft=parseVoiceIntent('Gestern 23 Euro 50 beim Spar ausgegeben',{now});
test('recognition is only a proposal; confirmation is mandatory',()=>{
 assert.equal(draft.kind,'booking_draft');
 assert.deepEqual(prepareConfirmedVoiceBooking(draft),{ok:false,reason:'confirmation_required'});
 assert.deepEqual(prepareConfirmedVoiceBooking(draft,{confirmed:true}),{
  ok:true,booking:{type:'expense',amountCents:2350,bookedOn:'2026-11-20',category:'Lebensmittel'}
 });
});
test('queries and unknown intents cannot be booked',()=>{
 assert.equal(validateVoiceBookingDraft(parseVoiceIntent('Zeig mir meine Ausgaben vom November',{now})).reason,'not_booking_draft');
 assert.equal(validateVoiceBookingDraft(parseVoiceIntent('unverständlich',{now})).reason,'not_booking_draft');
});
test('reject malformed, negative, fractional and huge cent amounts',()=>{
 for(const amountCents of [0,-1,1.5,NaN,Infinity,1000000000,'2350'])
  assert.equal(validateVoiceBookingDraft({...draft,amountCents}).reason,'invalid_amount');
});
test('reject impossible dates and malformed categories',()=>{
 for(const bookedOn of ['2026-02-30','2026-13-01','2026-11-1','today','0000-01-01','1899-12-31','2101-01-01'])
  assert.equal(validateVoiceBookingDraft({...draft,bookedOn}).reason,'invalid_date');
 assert.equal(validateVoiceBookingDraft({...draft,category:{name:'food'}}).reason,'invalid_category');
});
test('never accept a draft that has lost its confirmation marker',()=>{
 assert.equal(validateVoiceBookingDraft({...draft,needsConfirmation:false}).reason,'confirmation_required');
});

test('voice confirmation uses the same year bounds as the booking form',()=>{
 for(const bookedOn of ['1900-01-01','2100-12-31','2028-02-29'])
  assert.equal(validateVoiceBookingDraft({...draft,bookedOn}).ok,true);
 for(const bookedOn of ['0000-01-01','1899-12-31','2101-01-01','2027-02-29'])
  assert.equal(validateVoiceBookingDraft({...draft,bookedOn}).reason,'invalid_date');
});
