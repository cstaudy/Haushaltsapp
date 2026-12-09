import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSharedBookingRequest} from './shared-finance-contract.js';
const base={contract_version:1,household_id:'h1',request_id:'r1',members:[{id:'u1'},{id:'u2'}],entry:{author_id:'u1',payer_id:'u2',amount_cents:10001,booked_on:'2026-11-23',visibility:'shared'},approvals:['u1','u2'],split:{mode:'fixed_percent',shares:{u1:50,u2:50}}};
test('validates two-person shared booking contract',()=>assert.equal(validateSharedBookingRequest(base).entry.payer_id,'u2'));
test('rejects foreign member, impossible date and duplicate approval',()=>{assert.throws(()=>validateSharedBookingRequest({...base,entry:{...base.entry,payer_id:'u9'}}),/Buchung/);assert.throws(()=>validateSharedBookingRequest({...base,entry:{...base.entry,booked_on:'2026-02-30'}}),/Buchung/);assert.throws(()=>validateSharedBookingRequest({...base,approvals:['u1','u1']}),/Freigaben/)});
test('rejects invalid split and unknown contract version',()=>{assert.throws(()=>validateSharedBookingRequest({...base,contract_version:2}),/Vertrag/);assert.throws(()=>validateSharedBookingRequest({...base,split:{mode:'fixed_percent',shares:{u1:30,u2:30}}}),/100/)});
test('defaults and validates shared income kind',()=>{assert.equal(validateSharedBookingRequest(base).entry.kind,'expense');assert.equal(validateSharedBookingRequest({...base,entry:{...base.entry,kind:'income'}}).entry.kind,'income');assert.throws(()=>validateSharedBookingRequest({...base,entry:{...base.entry,kind:'transfer'}}),/Buchung/)})
test('does not mutate request',()=>{const before=JSON.stringify(base);validateSharedBookingRequest(base);assert.equal(JSON.stringify(base),before)});

