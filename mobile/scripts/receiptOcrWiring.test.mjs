import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
const panel=readFileSync(new URL('../src/ReceiptOcrDraftPanel.jsx',import.meta.url),'utf8');
test('documents route mounts household-scoped receipt preview',()=>{
 assert.match(app,/import ReceiptOcrDraftPanel from '\.\/src\/ReceiptOcrDraftPanel'/);
 assert.match(app,/page==='documents'[\s\S]{0,180}<ReceiptOcrDraftPanel key=\{String\(household\)\} householdId=\{household\}/);
});
test('confirmed receipt proposal only prefills expense form and navigates',()=>{
 assert.match(app,/proposal\.householdId!==household/);
 assert.match(app,/setEntryType\('expense'\)/);
 assert.match(app,/setEntryReceipt\(null\)/);
 assert.match(app,/navigate\('entry'\)/);
 const start=app.indexOf('<ReceiptOcrDraftPanel');
 const end=app.indexOf('/>',start);
 const handoff=app.slice(start,end);
 assert.doesNotMatch(handoff,/saveExpense|saveIncome|addLocalDocument|saveAccountLinkedBooking/);
});
test('OCR preview requires explicit press and never saves itself',()=>{
 assert.match(panel,/onPress=\{preview\}/);
 assert.match(panel,/onPress=\{accept\}/);
 assert.match(panel,/confirmReceiptOcrDraft\(/);
 assert.doesNotMatch(panel,/saveExpense|saveIncome|addLocalDocument|fetch\(/);
});
