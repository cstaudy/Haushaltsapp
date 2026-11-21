import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
const start=app.indexOf('function changeHousehold(next){');
const end=app.indexOf('function navigate(next)',start);
assert.ok(start>=0&&end>start,'household switch function found');
const reset=app.slice(start,end);
test('blocks household change during financial and document writes',()=>{
 for(const token of ['entrySavingRef.current','transferSavingRef.current','documentImportBusyRef.current','otherFinancialWritesRef.current>0'])
  assert.ok(reset.includes(token),token);
});
test('invalidates stale report and storage audits',()=>{
 for(const token of ['storageAuditGenerationRef.current++','reportGenerationRef.current++','setReport(null)','setAccounts([])','setStoredDocuments([])','setBookingJournal([])'])
  assert.ok(reset.includes(token),token);
});
test('clears sensitive entry, voice, document and account selections',()=>{
 for(const token of ['setEntryReceipt(null)','setPickedDocument(null)','setDocumentPreview(null)','setSharedDraft(null)','setVoiceQueryMetric(null)','setVoiceCategoryWarning(null)','setMerchants([])','setEntryType(\'expense\')','setAmount(\'\')','setDescription(\'\')','setEntryAccount(\'none\')'])
  assert.ok(reset.includes(token),token);
});
test('clears old household financial form drafts',()=>{
 for(const token of ['setBudgetAmount(\'\')','setJointBudgetAmount(\'\')','setSavingsName(\'\')','setSavingsTarget(\'\')','setBankName(\'\')','setAccountBalance(\'\')','setCostAmount(\'\')','setLoanRemaining(\'\')'])
  assert.ok(reset.includes(token),token);
});
test('returns to overview and sets next household only after reset',()=>{
 const clear=reset.indexOf('setDocumentPreview(null)');
 const page=reset.indexOf("setPage('overview')");
 const switchTo=reset.indexOf('setHousehold(next)');
 assert.ok(clear>=0&&page>clear&&switchTo>page);
});
