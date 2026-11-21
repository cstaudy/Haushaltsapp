import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareVoiceSpeechOutput as prepare} from './voiceSpeechOutput.mjs';
const summary={kind:'month_summary',metric:'expense',year:2026,month:11,amountCents:12345,confirmed:true,privateDevice:true};
test('prepares German monthly speech only after explicit confirmation',()=>{
 const result=prepare(summary);
 assert.equal(result.ok,true);
 assert.match(result.text,/Ausgaben.*November 2026.*123,45 Euro/);
 assert.equal(result.requiresExplicitPlayback,true);
 assert.ok(Object.isFrozen(result));
});
test('requires privacy and playback confirmation',()=>{
 assert.equal(prepare({...summary,privateDevice:false}).reason,'privacy_confirmation_required');
 assert.equal(prepare({...summary,privateDevice:undefined}).ok,false);
 assert.equal(prepare({...summary,confirmed:false}).reason,'confirmation_required');
});
test('rejects invalid metric, dates and amounts',()=>{
 for(const changes of [{metric:'balance'},{month:13},{month:0},{year:1899},{amountCents:-1},{amountCents:1.5},{amountCents:Infinity}]){
  assert.equal(prepare({...summary,...changes}).ok,false);
 }
});
test('never includes merchant, account, household, receipt or transcript in spoken text',()=>{
 const result=prepare({...summary,merchant:'PRIVATE_MERCHANT',account:'PRIVATE_ACCOUNT',household:'PRIVATE_HOUSEHOLD',receiptText:'PRIVATE_RECEIPT',transcript:'PRIVATE_TRANSCRIPT'});
 for(const secret of ['PRIVATE_MERCHANT','PRIVATE_ACCOUNT','PRIVATE_HOUSEHOLD','PRIVATE_RECEIPT','PRIVATE_TRANSCRIPT'])assert.equal(result.text.includes(secret),false);
});
test('booking acknowledgment never claims a booking was saved',()=>{
 const result=prepare({kind:'booking_confirmation',confirmed:true,privateDevice:true});
 assert.equal(result.ok,true);
 assert.match(result.text,/vor dem Speichern/);
 assert.doesNotMatch(result.text,/gespeichert/);
});
test('rejects unknown speech intents and unconfirmed bookings',()=>{
 assert.equal(prepare({kind:'unknown',confirmed:true,privateDevice:true}).reason,'unsupported_kind');
 assert.equal(prepare({kind:'booking_confirmation',confirmed:false,privateDevice:true}).reason,'confirmation_required');
});
