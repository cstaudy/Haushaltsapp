import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVoiceIntent} from './voiceIntent.mjs';
const now=new Date(2026,10,21,12);
test('German expense transcription produces a draft, never a booking',()=>{
 assert.deepEqual(parseVoiceIntent('Gestern 23 Euro 50 beim Spar für Lebensmittel ausgegeben',{now}),{
  kind:'booking_draft',type:'expense',amountCents:2350,bookedOn:'2026-11-20',category:'Lebensmittel',
  transcript:'Gestern 23 Euro 50 beim Spar für Lebensmittel ausgegeben',needsConfirmation:true});
});
test('income with comma cents and relative day',()=>{
 const x=parseVoiceIntent('Vorgestern 1200,75 Euro Gehalt erhalten',{now});
 assert.equal(x.kind,'booking_draft');assert.equal(x.type,'income');assert.equal(x.amountCents,120075);
 assert.equal(x.bookedOn,'2026-11-19');
});
test('simple month query returns structured read-only intent',()=>{
 assert.deepEqual(parseVoiceIntent('Zeig mir meine Ausgaben vom November',{now}),{
  kind:'query',metric:'expense',year:2026,month:11,needsConfirmation:true});
});
test('future named month means previous year when no year given',()=>{
 const x=parseVoiceIntent('Zeig mir meine Ausgaben vom Dezember',{now});
 assert.equal(x.year,2025);assert.equal(x.month,12);
});
test('ambiguous type and missing amount are rejected',()=>{
 assert.equal(parseVoiceIntent('100 Euro eingenommen und ausgegeben',{now}).kind,'unknown');
 assert.equal(parseVoiceIntent('Ich habe beim Spar ausgegeben',{now}).reason,'missing_amount');
});
test('never guesses amounts from unsupported spoken number words',()=>{
 assert.equal(parseVoiceIntent('fünfundzwanzig Euro ausgegeben',{now}).kind,'unknown');
});
test('invalid transcript and multiple months rejected',()=>{
 assert.equal(parseVoiceIntent(' ',{now}).kind,'unknown');
 assert.equal(parseVoiceIntent('Ausgaben November und Dezember anzeigen',{now}).reason,'ambiguous_month');
});

test('short natural expense without explicit verb is accepted',()=>{
 const x=parseVoiceIntent('35 Euro Tanken',{now});
 assert.equal(x.kind,'booking_draft');assert.equal(x.type,'expense');
 assert.equal(x.amountCents,3500);assert.equal(x.category,'Mobilität');
 assert.equal(x.needsConfirmation,true);
});

test('grouped currency must not be silently truncated to a smaller amount',()=>{
 assert.deepEqual(parseVoiceIntent('1.234,56 Euro ausgegeben',{now}),{kind:'unknown',reason:'unsupported_amount_format'});
 assert.deepEqual(parseVoiceIntent('2 345 Euro Gehalt erhalten',{now}),{kind:'unknown',reason:'unsupported_amount_format'});
});

test('multiple spoken amounts require clarification, never choose the first',()=>{
 assert.deepEqual(parseVoiceIntent('12 Euro und 34 Euro ausgegeben',{now}),{kind:'unknown',reason:'ambiguous_amount'});
 assert.deepEqual(parseVoiceIntent('10 € und 20 € erhalten',{now}),{kind:'unknown',reason:'ambiguous_amount'});
});

test('three or more decimal places are never silently rounded or truncated',()=>{
 assert.deepEqual(parseVoiceIntent('12,345 Euro ausgegeben',{now}),{kind:'unknown',reason:'unsupported_amount_format'});
 assert.deepEqual(parseVoiceIntent('12.345 Euro erhalten',{now}),{kind:'unknown',reason:'unsupported_amount_format'});
});

test('single fractional digit represents ten cents, not one cent',()=>{
 const comma=parseVoiceIntent('12,3 Euro ausgegeben',{now});
 assert.equal(comma.kind,'booking_draft');
 assert.equal(comma.amountCents,1230);
 const dot=parseVoiceIntent('12.3 Euro erhalten',{now});
 assert.equal(dot.kind,'booking_draft');
 assert.equal(dot.amountCents,1230);
});

test('negative amounts must never become positive booking drafts',()=>{
 for(const sentence of ['-12 Euro ausgegeben','−12,50 Euro ausgegeben','- 8 € erhalten']){
  assert.deepEqual(parseVoiceIntent(sentence,{now}),{kind:'unknown',reason:'negative_amount'});
 }
});

test('spoken income query uses income metric, not expenses',()=>{
 assert.deepEqual(parseVoiceIntent('Zeig mir wie viel ich im November eingenommen habe',{now}),{
  kind:'query',metric:'income',year:2026,month:11,needsConfirmation:true
 });
});
test('mixed income and expense query requires clarification',()=>{
 assert.deepEqual(parseVoiceIntent('Zeig mir Einnahmen und Ausgaben vom November',{now}),{
  kind:'unknown',reason:'ambiguous_query_metric'
 });
});

test('spoken cents with three digits are rejected instead of silently truncated',()=>{
 for(const sentence of ['12 Euro 150 Cent ausgegeben','12 Euro und 150 Cent ausgegeben','12 Euro 150 ausgegeben']){
  assert.deepEqual(parseVoiceIntent(sentence,{now}),{kind:'unknown',reason:'unsupported_amount_format'});
 }
 const valid=parseVoiceIntent('12 Euro 50 Cent ausgegeben',{now});
 assert.equal(valid.kind,'booking_draft');
 assert.equal(valid.amountCents,1250);
});

test('conflicting decimal euros and extra spoken cents require clarification',()=>{
 for(const sentence of ['12,34 Euro und 56 Cent ausgegeben','12.50 € 20 Cent erhalten']){
  assert.deepEqual(parseVoiceIntent(sentence,{now}),{kind:'unknown',reason:'ambiguous_amount'});
 }
 const valid=parseVoiceIntent('12 Euro und 34 Cent ausgegeben',{now});
 assert.equal(valid.kind,'booking_draft');
 assert.equal(valid.amountCents,1234);
});

test('conflicting query years are not silently reduced to the first year',()=>{
 assert.deepEqual(parseVoiceIntent('Zeig mir Ausgaben November 2025 und 2026',{now}),{
  kind:'unknown',reason:'ambiguous_year'
 });
 const valid=parseVoiceIntent('Zeig mir Ausgaben November 2025',{now});
 assert.equal(valid.kind,'query');
 assert.equal(valid.year,2025);
});

test('two spoken cent amounts cannot silently discard the second one',()=>{
 for(const sentence of ['12 Euro 34 Cent und 20 Cent ausgegeben','12 Euro und 34 Cent plus 20 Cent erhalten']){
  assert.deepEqual(parseVoiceIntent(sentence,{now}),{kind:'unknown',reason:'ambiguous_amount'});
 }
 const valid=parseVoiceIntent('12 Euro 34 Cent ausgegeben',{now});
 assert.equal(valid.kind,'booking_draft');
 assert.equal(valid.amountCents,1234);
});

test('named month conflicting with this month is not silently selected',()=>{
 assert.deepEqual(parseVoiceIntent('Zeig mir Ausgaben Oktober und diesen Monat',{now}),{
  kind:'unknown',reason:'ambiguous_month'
 });
 const valid=parseVoiceIntent('Zeig mir Ausgaben November und diesen Monat',{now});
 assert.equal(valid.kind,'query');
 assert.equal(valid.month,11);
});

test('contradictory relative booking dates require clarification',()=>{
 assert.deepEqual(parseVoiceIntent('Gestern und vorgestern 12 Euro ausgegeben',{now}),{
  kind:'unknown',reason:'ambiguous_date'
 });
 const valid=parseVoiceIntent('Gestern 12 Euro ausgegeben',{now});
 assert.equal(valid.kind,'booking_draft');
 assert.equal(valid.bookedOn,'2026-11-20');
});
