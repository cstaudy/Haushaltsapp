const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/database.js'),'utf8');
function body(name){const start=source.indexOf('export async function '+name+'(');assert.notEqual(start,-1,'Missing '+name);const next=source.slice(start+1).search(/\nexport (?:async )?function /);const end=next<0?source.length:start+1+next;return source.slice(start,end)}
test('ordinary journal void refuses account-linked bookings',()=>{
 const fn=body('voidBooking');
 assert.match(fn,/SELECT entry_id FROM account_booking_links/);
 assert.match(fn,/if\(linked\)throw Error/);
 assert.match(fn,/withLocalTransaction\(db,async tx=>/);
});
test('all balance-changing reversals and corrections are serialized',()=>{
 for(const name of ['voidAccountLinkedBooking','reverseAccountTransfer','reconcileAccountBalance']){
  const fn=body(name);
  assert.match(fn,/withLocalTransaction\(db,async tx=>/);
  assert.doesNotMatch(fn,/await db\.(?:getFirstAsync|runAsync)\(/);
 }
});

test('SQLite transaction adapter keeps web support and native exclusivity',()=>{
 assert.match(source,/async function withLocalTransaction\(db,work\)/);
 assert.match(source,/typeof window!=='undefined'.*withTransactionAsync/);
 assert.match(source,/db\.withExclusiveTransactionAsync\(work\)/);
});

test('standalone postings validate positive integer cents and calendar dates',()=>{
 for(const name of ['saveIncome','saveExpense','saveExpenseWithReceipt']){
  const fn=body(name);
  assert.match(fn,/Number\.isSafeInteger\(amountCents\)/);
  assert.match(fn,/amountCents<=0/);
  assert.match(fn,/validReportDate\(date\)/);
 }
});
test('expense and receipt postings use exclusive transactions',()=>{
 for(const name of ['saveExpense','saveExpenseWithReceipt']){
  const fn=body(name);
  assert.match(fn,/withLocalTransaction\(db,async tx=>/);
  assert.doesNotMatch(fn,/await db\.runAsync\(/);
 }
});
test('standalone postings bind the operation key to the same transaction',()=>{
 for(const name of ['saveIncome','saveExpense','saveExpenseWithReceipt']){
  const fn=body(name);
  assert.match(fn,/operationKey=null/);
  assert.match(fn,/ensureIdempotencyTable\(\)/);
  assert.match(fn,/existingOperation\(tx,/);
  assert.match(fn,/recordOperation\(tx,/);
  assert.match(fn,/withLocalTransaction\(db,async tx=>/);
  assert.match(fn,/assertHouseholdExists\(tx,householdId\)/);
 }
});
test('booking recovery drafts persist only bounded, explicit local metadata',()=>{
 assert.match(source,/CREATE TABLE IF NOT EXISTS booking_operation_drafts/);
 assert.match(source,/payload_json TEXT NOT NULL/);
 assert.match(source,/export async function saveBookingOperationDraft\(/);
 assert.match(source,/export async function listBookingOperationDrafts\(/);
 assert.match(source,/export async function clearBookingOperationDraft\(/);
 assert.match(source,/payloadJson\.length>20000/);
 assert.match(source,/Buchungsvorbereitung ist beschädigt/);
});

test('manual account edits serialize read, audit and balance update',()=>{
 const fn=body('updateFinancialAccount');
 assert.match(fn,/withLocalTransaction\(db,async tx=>/);
 assert.match(fn,/account_balance_adjustments/);
 assert.doesNotMatch(fn,/await db\.(?:getFirstAsync|runAsync)\(/);
});
test('budget spending counts only active expense entries',()=>{
 const fn=body('getPeriodReport');
 assert.match(fn,/e\.kind='expense' AND \(a\.category_id=b\.category_id OR allocated\.parent_id=b\.category_id\)/);
});

test('account-linked postings and transfers reject nonnumeric account identifiers',()=>{
 const booking=body('saveAccountLinkedBooking');
 const transfer=body('transferBetweenAccounts');
 for(const expression of ['Number.isSafeInteger(householdId)','Number.isSafeInteger(accountId)'])assert.ok(booking.includes(expression));
 for(const expression of ['Number.isSafeInteger(householdId)','Number.isSafeInteger(fromId)','Number.isSafeInteger(toId)'])assert.ok(transfer.includes(expression));
});

test('receipt hashes are validated and persisted in receipt inserts',()=>{
 const expense=body('saveExpenseWithReceipt');
 const account=body('saveAccountLinkedBooking');
 for(const fn of [expense,account]){
  assert.match(fn,/receipt(?:\?\.|\.)sha256!==undefined/);
  assert.match(fn,/Belegintegrität ungültig/);
  assert.match(fn,/entry_id,sha256,finance_scope,owner_user_key/);
  assert.match(fn,/receipt\.sha256\|\|null/);
 }
});

test('booking and recurring-plan writes reject dangling category references',()=>{
 const expense=body('saveExpense');
 const receipt=body('saveExpenseWithReceipt');
 const account=body('saveAccountLinkedBooking');
 for(const fn of [expense,receipt])assert.match(fn,/assertCategoryReferences\(tx,allocations\.map\(a=>a\.categoryId\)\)/);
 assert.match(account,/assertCategoryReferences\(tx,\[categoryId\]\)/);
  for(const name of ['addRecurringCost','updateRecurringCost','addRecurringPlan','updateRecurringPlan']){
  const fn=body(name);
  assert.match(fn,/optionalCategoryId\(categoryId\)/);
  assert.match(fn,/assertCategoryReferences\(db,\[normalizedCategoryId\]\)/);
 }
});

test('planning and savings creation requires an existing household',()=>{
  for(const name of ['addRecurringCost','addRecurringPlan','addRecurringIncomePlan','addLoan','createSavingsGoal','createSavingsGoalWithTargetDate','createPet','addVehiclePlan','addFamilyPlan','createFutureScenario']){
  const fn=body(name);
  assert.match(fn,/assertHouseholdExists\(/);
 }
});

test('joint planning reads and writes require an existing household',()=>{
 assert.match(body('getJointPlan'),/assertHouseholdExists\(/);
});

test('module preferences require an existing household',()=>{
 const start=source.indexOf('async function prepareModuleScope');
 assert.notEqual(start,-1);
 assert.match(source.slice(start,start+240),/assertHouseholdExists\(/);
});

test('direct document imports require an existing household',()=>{
 for(const name of ['addLocalDocumentWithMetadata','addLocalDocument'])assert.match(body(name),/assertHouseholdExists\(/);
});

test('booking recovery drafts require an existing household',()=>{
 for(const name of ['saveBookingOperationDraft','listBookingOperationDrafts'])assert.match(body(name),/assertHouseholdExists\(/);
 assert.match(body('saveBookingOperationDraft'),/Vorgangsschlüssel gehört zu anderem Haushalt oder Benutzer/);
});

test('detail settings require an existing household and known value',()=>{
 assert.match(body('getDetailLevel'),/assertHouseholdExists\(/);
 assert.match(body('setDetailLevel'),/assertHouseholdExists\(/);
 assert.match(body('setDetailLevel'),/Darstellungsstufe ungültig/);
});

test('shopping list operations require an existing household',()=>{
 for(const name of ['listShoppingItems','addShoppingItem','toggleShoppingItem','deleteShoppingItem'])assert.match(body(name),/assertHouseholdExists\(/);
});

test('recurring plan reads require an existing household',()=>{
  for(const name of ['listRecurringCosts','listRecurringPlans','listRecurringIncomePlans'])assert.match(body(name),/assertHouseholdExists\(/);
});

test('household-scoped planning and account reads require an existing household',()=>{
 for(const name of ['listFinancialAccounts','listLoans','listAccountTransfers','listBalanceAdjustments','listPets','listVehiclePlans','listFamilyPlans','listFutureScenarios','listPlanningEntries'])assert.match(body(name),/assertHouseholdExists\(/);
});

test('reports, savings and document reads require an existing household',()=>{
 assert.match(source,/async function getPeriodReportForScopeSecure\([\s\S]*?await assertHouseholdExists\(db,householdId\)/);
 for(const name of ['listSavingsGoals','listSavingsDeposits','listAllSavingsDeposits','listLocalDocuments','listReceiptExpenses','listBookingJournal','listAccountBookingLinks'])assert.match(body(name),/assertHouseholdExists\(/);
});

