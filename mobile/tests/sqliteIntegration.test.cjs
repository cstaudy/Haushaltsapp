// SQLite integration tests against the real database module using Node 22's built-in SQLite.
// No Expo runtime or external packages are required.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');

const money=fs.readFileSync(path.join(__dirname,'../src/moneyRules.js'),'utf8');
const moneyUrl='data:text/javascript;base64,'+Buffer.from(money).toString('base64');
const modulePreferences=fs.readFileSync(path.join(__dirname,'../src/modulePreferences.mjs'),'utf8');
const modulePreferencesUrl='data:text/javascript;base64,'+Buffer.from(modulePreferences).toString('base64');
let databaseSource=fs.readFileSync(path.join(__dirname,'../src/database.js'),'utf8');
const fakeSQLite={openDatabaseAsync:async()=>adapter};
const adapter={
 execAsync:async sql=>sqlite.exec(sql),
 runAsync:async(sql,...params)=>{const r=sqlite.prepare(sql).run(...params);return {changes:Number(r.changes),lastInsertRowId:Number(r.lastInsertRowid)}},
 getFirstAsync:async(sql,...params)=>sqlite.prepare(sql).get(...params)||null,
 getAllAsync:async(sql,...params)=>sqlite.prepare(sql).all(...params),
 withExclusiveTransactionAsync:async callback=>{sqlite.exec('BEGIN IMMEDIATE');try{const result=await callback(adapter);sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}},
 withTransactionAsync:async callback=>{sqlite.exec('BEGIN');try{const result=await callback();sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}
};
const sqlite=new DatabaseSync(':memory:');
databaseSource=databaseSource.replace("import {checkedBalanceChange} from './moneyRules';",'import {checkedBalanceChange} from '+JSON.stringify(moneyUrl)+';');
databaseSource=databaseSource.replace("import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from './modulePreferences.mjs';",'import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from '+JSON.stringify(modulePreferencesUrl)+';');
databaseSource=databaseSource.replace("import * as SQLite from 'expo-sqlite';",'const SQLite=globalThis.__testSQLite;');
assert.ok(databaseSource.includes('globalThis.__testSQLite'),'Expo SQLite import replacement failed');
globalThis.__testSQLite=fakeSQLite;
const modulePromise=import('data:text/javascript;base64,'+Buffer.from(databaseSource).toString('base64'));

// Keep one test to avoid races on the shared in-memory database.
test('SQLite: posting validation, rollback, journal void and account guard',async()=>{
 const db=await modulePromise;
 await db.initDatabase();
 const householdId=(await adapter.getFirstAsync('SELECT id FROM households LIMIT 1')).id;
 const categoryId=(await adapter.getFirstAsync('SELECT id FROM categories LIMIT 1')).id;
 const date=new Date().toISOString().slice(0,10);
 const budgetRowCountBefore=(await adapter.getFirstAsync('SELECT COUNT(*) count FROM budgets')).count;
 await db.upsertBudget({householdId,categoryId,period:'month',amountCents:0});
 assert.equal((await adapter.getFirstAsync('SELECT amount_cents FROM budgets WHERE household_id=? AND category_id=? AND period=?',householdId,categoryId,'month')).amount_cents,0);
 for(const invalid of [
  {householdId:0,categoryId,period:'month',amountCents:100},
  {householdId:'1',categoryId,period:'month',amountCents:100},
  {householdId:999999,categoryId,period:'month',amountCents:100},
  {householdId,categoryId:0,period:'month',amountCents:100},
  {householdId,categoryId:999999,period:'month',amountCents:100},
  {householdId,categoryId,period:'invalid',amountCents:100},
  {householdId,categoryId,period:'month',amountCents:-1},
  {householdId,categoryId,period:'month',amountCents:Number.MAX_SAFE_INTEGER+1}
 ]) await assert.rejects(db.upsertBudget(invalid));
 assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM budgets')).count,budgetRowCountBefore+1);
 for(const bad of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1]){
  await assert.rejects(db.saveIncome({householdId,amountCents:bad,date}));
  await assert.rejects(db.saveExpense({householdId,amountCents:bad,date,allocations:[{categoryId,amountCents:bad}]}));
 }
 await assert.rejects(db.saveIncome({householdId:0,amountCents:100,date}),/Haushalt/);
 await assert.rejects(db.saveExpense({householdId:'1',amountCents:100,date,allocations:[{categoryId,amountCents:100}]}),/Haushalt/);
 await assert.rejects(db.saveIncome({householdId,amountCents:100,date:'2026-02-30'}));
 await db.saveIncome({householdId,amountCents:12000,date,description:'Testlohn'});
 assert.equal((await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='income'")).count,1);
  const incomeOperationKey='sqlite_income_idempotency_01';
  const idempotencyDate='2000-01-02';
  const incomeFirst=await db.saveIncome({householdId,amountCents:12500,date:idempotencyDate,description:'Idempotente Einnahme',operationKey:incomeOperationKey});
  const incomeSecond=await db.saveIncome({householdId,amountCents:12500,date:idempotencyDate,description:'Idempotente Einnahme',operationKey:incomeOperationKey});
  assert.equal(incomeSecond,incomeFirst,'repeated income operation must return the original entry');
  assert.equal((await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='income'")).count,2);
  await assert.rejects(db.saveIncome({householdId,amountCents:12501,date:idempotencyDate,description:'Idempotente Einnahme',operationKey:incomeOperationKey}),/Vorgangsschlüssel/);
  const recoveryOperationKey='sqlite_crash_recovery_01';
  await db.saveBookingOperationDraft({householdId,operationKey:recoveryOperationKey,financeScope:'private',ownerUserKey:'local-device',payload:{entryType:'income',entryScope:'private',amountCents:12600,date:idempotencyDate,description:'Crash-Recovery Einnahme',merchantId:null,categoryId:null,accountId:null}});
  db.resetDbConnection();
  const recoveredDrafts=await db.listBookingOperationDrafts(householdId,'private','local-device');
  assert.equal(recoveredDrafts.length,1,'an unfinished booking draft must survive a database connection restart');
  assert.equal(recoveredDrafts[0].operation_key,recoveryOperationKey);
  const recoveredIncome=await db.saveIncome({householdId,amountCents:12600,date:idempotencyDate,description:'Crash-Recovery Einnahme',operationKey:recoveryOperationKey});
  await db.clearBookingOperationDraft(recoveryOperationKey);
  assert.equal((await db.listBookingOperationDrafts(householdId,'private','local-device')).length,0,'a committed booking must clear its recovery draft');
  assert.equal((await adapter.getFirstAsync('SELECT id FROM entries WHERE id=?',recoveredIncome)).id,recoveredIncome);
  const expenseOperationKey='sqlite_expense_idempotency_01';
  const expenseCountBeforeIdempotency=(await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='expense'")).count;
  const expenseFirst=await db.saveExpense({householdId,amountCents:1100,date:idempotencyDate,description:'Idempotente Ausgabe',allocations:[{categoryId,amountCents:1100}],operationKey:expenseOperationKey});
  const expenseSecond=await db.saveExpense({householdId,amountCents:1100,date:idempotencyDate,description:'Idempotente Ausgabe',allocations:[{categoryId,amountCents:1100}],operationKey:expenseOperationKey});
  assert.equal(expenseSecond,expenseFirst,'repeated expense operation must return the original entry');
  assert.equal((await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='expense'")).count,expenseCountBeforeIdempotency+1);
  const receiptOperationKey='sqlite_receipt_idempotency_01';
  const documentCountBeforeIdempotency=(await adapter.getFirstAsync('SELECT COUNT(*) count FROM local_documents')).count;
  const receiptPayload={householdId,amountCents:1300,date:idempotencyDate,description:'Idempotenter Beleg',allocations:[{categoryId,amountCents:1300}],receipt:{name:'synthetic-idempotency.png',mimeType:'image/png',relativePath:'synthetic_receipt_idempotency_01.png'},operationKey:receiptOperationKey};
  const receiptFirst=await db.saveExpenseWithReceipt(receiptPayload);
  const receiptSecond=await db.saveExpenseWithReceipt(receiptPayload);
  assert.equal(receiptSecond,receiptFirst,'repeated receipt operation must return the original entry');
  assert.equal((await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='expense'")).count,expenseCountBeforeIdempotency+2);
  assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM local_documents')).count,documentCountBeforeIdempotency+1);
  const expenseCountBeforeInvalid=(await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='expense'")).count;
  await assert.rejects(db.saveExpense({householdId,amountCents:1000,date,allocations:[{categoryId,amountCents:900}]}));
  assert.equal((await adapter.getFirstAsync("SELECT COUNT(*) count FROM entries WHERE kind='expense'")).count,expenseCountBeforeInvalid);
 sqlite.exec("CREATE TRIGGER reject_test_allocation BEFORE INSERT ON allocations WHEN NEW.amount_cents=777 BEGIN SELECT RAISE(ABORT, 'simulated allocation failure'); END");
 const beforeFailedWrite=(await adapter.getFirstAsync('SELECT COUNT(*) count FROM entries')).count;
 await assert.rejects(db.saveExpense({householdId,amountCents:777,date,allocations:[{categoryId,amountCents:777}]}),/simulated allocation failure/);
 assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM entries')).count,beforeFailedWrite,'failed allocation must roll back parent entry');
 sqlite.exec('DROP TRIGGER reject_test_allocation');
 await db.saveExpense({householdId,amountCents:1000,date,allocations:[{categoryId,amountCents:1000}]});
  const expense=await adapter.getFirstAsync("SELECT id FROM entries WHERE kind='expense' AND booked_on=? ORDER BY id DESC LIMIT 1",date);
 await db.upsertBudget({householdId,categoryId,period:'month',amountCents:5000});
 const reportBefore=await db.getPeriodReport(householdId,'month');
 const budgetBefore=reportBefore.budgets.find(b=>b.category_name==='Lebensmittel')||reportBefore.budgets.find(b=>b.spent_cents===1000);
 assert.ok(budgetBefore,'expected test budget');
 assert.equal(budgetBefore.spent_cents,1000);
 await db.voidBooking(householdId,expense.id);
 assert.equal((await adapter.getFirstAsync('SELECT kind FROM entries WHERE id=?',expense.id)).kind,'void_expense');
 const reportAfter=await db.getPeriodReport(householdId,'month');
 const budgetAfter=reportAfter.budgets.find(b=>b.id===budgetBefore.id);
 assert.equal(budgetAfter.spent_cents,0,'voided expenses must not consume budgets');

 await assert.rejects(db.voidBooking(householdId,expense.id));
 const account=await adapter.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of) VALUES(?,?,?,?)',householdId,'Testkonto',50000,date);
 const otherHousehold=await adapter.runAsync('INSERT INTO households(name) VALUES(?)','Anderer Haushalt');
 const otherAccount=await adapter.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of) VALUES(?,?,?,?)',otherHousehold.lastInsertRowId,'Fremdkonto',70000,date);
 assert.equal((await db.listFinancialAccounts(householdId)).length,1);
 assert.equal((await db.listFinancialAccounts(otherHousehold.lastInsertRowId)).length,1);
 for(const invalidId of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1,'1']) await assert.rejects(db.listFinancialAccounts(invalidId),/Haushalt/);
 await db.listBalanceAdjustments(householdId);
 const journalCountBeforeUpdate=(await adapter.getFirstAsync('SELECT COUNT(*) count FROM account_balance_adjustments')).count;
 for(const args of [['1',account.lastInsertRowId,'x',51000,date], [householdId,'1','x',51000,date], [householdId,0,'x',51000,date], [otherHousehold.lastInsertRowId,account.lastInsertRowId,'x',51000,date]]) await assert.rejects(db.updateFinancialAccount(...args));
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,50000);
 assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM account_balance_adjustments')).count,journalCountBeforeUpdate);
 await db.updateFinancialAccount(householdId,account.lastInsertRowId,'Testkonto geÃ¤ndert',51000,date);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,51000);
 assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM account_balance_adjustments')).count,journalCountBeforeUpdate+1);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',otherAccount.lastInsertRowId)).balance_cents,70000);
 const accountCountBefore=(await adapter.getFirstAsync('SELECT COUNT(*) count FROM financial_accounts')).count;
 const accountInput={name:'Neues Konto',balanceCents:-2500,asOf:date,bankName:'Testbank'};
 const validAccount=await db.addFinancialAccount(householdId,accountInput.name,accountInput.balanceCents,accountInput.asOf,accountInput.bankName);
 assert.equal((await adapter.getFirstAsync('SELECT household_id,balance_cents,bank_name FROM financial_accounts WHERE id=?',validAccount.lastInsertRowId)).household_id,householdId);
  const scopedAccount=await db.addFinancialAccount(householdId,'Privates Nutzerkonto',25000,date,'Testbank','private','user-a');
  assert.equal((await db.listFinancialAccounts(householdId,'private','user-a')).some(row=>row.id===scopedAccount.lastInsertRowId),true);
  assert.equal((await db.listFinancialAccounts(householdId,'private','user-b')).some(row=>row.id===scopedAccount.lastInsertRowId),false);
  await db.updateFinancialAccount(householdId,scopedAccount.lastInsertRowId,'Privates Nutzerkonto neu',26000,date,'Testbank','private','user-a');
  await assert.rejects(db.updateFinancialAccount(householdId,scopedAccount.lastInsertRowId,'Fremder Versuch',27000,date,'Testbank','private','user-b'),/Konto nicht gefunden/);
  await assert.rejects(db.saveAccountLinkedBooking({householdId,accountId:scopedAccount.lastInsertRowId,kind:'income',amountCents:100,date,categoryId,financeScope:'private',ownerUserKey:'user-b'}),/Konto nicht gefunden/);
  const scopedAccountEntry=await db.saveAccountLinkedBooking({householdId,accountId:scopedAccount.lastInsertRowId,kind:'income',amountCents:1000,date,description:'Private Kontoeinnahme',operationKey:'sqlite_scope_account_01',financeScope:'private',ownerUserKey:'user-a'});
  assert.equal((await adapter.getFirstAsync('SELECT finance_scope,owner_user_key FROM entries WHERE id=?',scopedAccountEntry)).owner_user_key,'user-a');
  assert.equal((await db.listBookingJournal(householdId,100,'private','user-b')).some(row=>row.id===scopedAccountEntry),false);
  await assert.rejects(db.voidAccountLinkedBooking(householdId,scopedAccountEntry,'private','user-b'),/Buchung bereits storniert|nicht vorhanden/);
  await db.voidAccountLinkedBooking(householdId,scopedAccountEntry,'private','user-a');
  const scopedLoan=await db.addLoan(householdId,'Privater Kredit',50000,2500,15,date,'private','user-a');
  assert.equal((await db.listLoans(householdId,'private','user-a')).some(row=>row.id===scopedLoan.lastInsertRowId),true);
  assert.equal((await db.listLoans(householdId,'private','user-b')).some(row=>row.id===scopedLoan.lastInsertRowId),false);
  await db.updateLoan(householdId,scopedLoan.lastInsertRowId,'Privater Kredit neu',49000,2500,15,date,'private','user-a');
  await assert.rejects(db.updateLoan(householdId,scopedLoan.lastInsertRowId,'Fremder Versuch',48000,2500,15,date,'private','user-b'),/Kredit nicht gefunden/);
  await assert.rejects(db.saveLoanDetails(householdId,scopedLoan.lastInsertRowId,24,3.5,date,'2026-12-15','private','user-b'),/Kredit nicht gefunden/);
 for(const args of [[0,'UngÃ¼ltig',100,date,''],['1','UngÃ¼ltig',100,date,''],[999999,'UngÃ¼ltig',100,date,''],[householdId,'UngÃ¼ltig',100,'2026-02-30',''],[householdId,'UngÃ¼ltig',Number.MAX_SAFE_INTEGER+1,date,'']]) await assert.rejects(db.addFinancialAccount(...args));
  assert.equal((await adapter.getFirstAsync('SELECT COUNT(*) count FROM financial_accounts')).count,accountCountBefore+2);
 for(const args of [['1',account.lastInsertRowId,51000,date],[householdId,'1',51000,date],[0,account.lastInsertRowId,51000,date],[householdId,999999,51000,date]]) await assert.rejects(db.reconcileAccountBalance(...args),/Kontostand|Konto|Haushalt/);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,51000);
 await assert.rejects(db.saveAccountLinkedBooking({householdId,accountId:String(account.lastInsertRowId),kind:'expense',amountCents:2000,date,categoryId}));
 await assert.rejects(db.saveAccountLinkedBooking({householdId,accountId:account.lastInsertRowId,kind:'expense',amountCents:2000,date,categoryId:'1'}));
 const entryId=await db.saveAccountLinkedBooking({householdId,accountId:account.lastInsertRowId,kind:'expense',amountCents:2000,date,categoryId,operationKey:'sqlite_test_0001'});
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,49000);
 await assert.rejects(db.voidBooking(householdId,entryId),/Kontogebundene Buchung/);
 assert.equal((await adapter.getFirstAsync('SELECT kind FROM entries WHERE id=?',entryId)).kind,'expense');
 const repeatedBooking=await db.saveAccountLinkedBooking({householdId,accountId:account.lastInsertRowId,kind:'expense',amountCents:2000,date,categoryId,operationKey:'sqlite_test_0001'});
 assert.equal(repeatedBooking,entryId,'repeated request must return the original entry');
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,49000);
  await assert.rejects(db.saveAccountLinkedBooking({householdId,accountId:account.lastInsertRowId,kind:'expense',amountCents:2500,date,categoryId,operationKey:'sqlite_test_0001'}),/Vorgangsschlüssel/);
 await db.voidAccountLinkedBooking(householdId,entryId);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,51000);
 await assert.rejects(db.voidAccountLinkedBooking(householdId,entryId));
 const transferAccount=await adapter.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of) VALUES(?,?,?,?)',householdId,'Zielkonto',10000,date);
 await db.listAccountTransfers(householdId);
 sqlite.exec('CREATE TRIGGER reject_test_transfer BEFORE INSERT ON account_transfers BEGIN SELECT RAISE(ABORT, \'simulated transfer failure\'); END');
 await assert.rejects(db.transferBetweenAccounts(householdId,account.lastInsertRowId,transferAccount.lastInsertRowId,3000,date,'Test','sqlite_transfer_fail'),/simulated transfer failure/);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,51000,'failed transfer must restore source');
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',transferAccount.lastInsertRowId)).balance_cents,10000,'failed transfer must restore destination');
 sqlite.exec('DROP TRIGGER reject_test_transfer');
 await assert.rejects(db.transferBetweenAccounts(householdId,String(account.lastInsertRowId),account.lastInsertRowId,100,date));
 await assert.rejects(db.transferBetweenAccounts(householdId,account.lastInsertRowId,String(account.lastInsertRowId),100,date));
 const transferId=await db.transferBetweenAccounts(householdId,account.lastInsertRowId,transferAccount.lastInsertRowId,3000,date,'Test','sqlite_transfer_01');
 const repeated=await db.transferBetweenAccounts(householdId,account.lastInsertRowId,transferAccount.lastInsertRowId,3000,date,'Test','sqlite_transfer_01');
 assert.equal(repeated,transferId);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,48000);
  await assert.rejects(db.transferBetweenAccounts(householdId,account.lastInsertRowId,transferAccount.lastInsertRowId,4000,date,'Test','sqlite_transfer_01'),/Vorgangsschlüssel/);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',transferAccount.lastInsertRowId)).balance_cents,13000);
 await db.reverseAccountTransfer(householdId,transferId);
 assert.equal((await adapter.getFirstAsync('SELECT balance_cents FROM financial_accounts WHERE id=?',account.lastInsertRowId)).balance_cents,51000);
 await assert.rejects(db.reverseAccountTransfer(householdId,transferId));
 await db.setModuleEnabled(householdId,'analysis',false,'user-a');
 await db.setModuleEnabled(householdId,'analysis',true,'user-b');
 assert.equal((await db.listEnabledModules(householdId,'user-a')).find(row=>row.module_key==='analysis').enabled,0);
 assert.equal((await db.listEnabledModules(householdId,'user-b')).find(row=>row.module_key==='analysis').enabled,1);
 await db.resetModulePreferences(householdId,'user-a');
 assert.equal((await db.listEnabledModules(householdId,'user-a')).length,0);
 const shoppingId=await db.addShoppingItem(householdId,{name:'Hafermilch',quantity:'2 Packungen',estimatedCents:499});
 assert.equal((await db.listShoppingItems(householdId)).find(item=>item.id===shoppingId).purchased,0);
 await db.toggleShoppingItem(householdId,shoppingId,true);
 assert.equal((await db.listShoppingItems(householdId)).find(item=>item.id===shoppingId).purchased,1);
 await assert.rejects(db.addShoppingItem(householdId,{name:'',quantity:'',estimatedCents:0}));
 await assert.rejects(db.toggleShoppingItem(householdId,shoppingId,'yes'));
 await db.deleteShoppingItem(householdId,shoppingId);
 assert.equal((await db.listShoppingItems(householdId)).some(item=>item.id===shoppingId),false);
 const vehicle=await db.addVehiclePlan(householdId,{name:'Synthetik-Auto',vehicleType:'car',monthlyFuelCents:10000,annualInsuranceCents:60000,annualTaxCents:12000,annualMaintenanceCents:50000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listVehiclePlans(householdId,'private','user-a')).find(item=>item.id===vehicle.lastInsertRowId).name,'Synthetik-Auto');
 assert.equal((await db.listVehiclePlans(householdId,'private','user-b')).some(item=>item.id===vehicle.lastInsertRowId),false);
 await db.updateVehiclePlan(householdId,vehicle.lastInsertRowId,{name:'Synthetik-Auto neu',vehicleType:'car',monthlyFuelCents:9000,annualInsuranceCents:60000,annualTaxCents:12000,annualMaintenanceCents:50000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listVehiclePlans(householdId,'private','user-a')).find(item=>item.id===vehicle.lastInsertRowId).name,'Synthetik-Auto neu');
 await assert.rejects(db.updateVehiclePlan(householdId,vehicle.lastInsertRowId,{name:'Fremder Versuch',vehicleType:'car',monthlyFuelCents:1,annualInsuranceCents:1,annualTaxCents:1,annualMaintenanceCents:1,financeScope:'private',ownerUserKey:'user-b'}),/Fahrzeugplan nicht gefunden/);
 await assert.rejects(db.addVehiclePlan(householdId,{name:'',monthlyFuelCents:1}));
 await assert.rejects(db.deleteVehiclePlan(householdId,vehicle.lastInsertRowId,'private','user-b'),/Fahrzeugplan nicht gefunden/);
 await db.deleteVehiclePlan(householdId,vehicle.lastInsertRowId,'private','user-a');
 const family=await db.addFamilyPlan(householdId,{name:'Synthetisches Kind',memberType:'child',monthlyFoodCents:15000,monthlyCareCents:5000,annualEducationCents:24000,annualHealthCents:12000,annualActivitiesCents:18000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listFamilyPlans(householdId,'private','user-a')).find(item=>item.id===family.lastInsertRowId).name,'Synthetisches Kind');
 assert.equal((await db.listFamilyPlans(householdId,'private','user-b')).some(item=>item.id===family.lastInsertRowId),false);
 await db.updateFamilyPlan(householdId,family.lastInsertRowId,{name:'Synthetisches Kind neu',memberType:'child',monthlyFoodCents:14000,monthlyCareCents:5000,annualEducationCents:24000,annualHealthCents:12000,annualActivitiesCents:18000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listFamilyPlans(householdId,'private','user-a')).find(item=>item.id===family.lastInsertRowId).name,'Synthetisches Kind neu');
 await assert.rejects(db.updateFamilyPlan(householdId,family.lastInsertRowId,{name:'Fremder Versuch',memberType:'child',monthlyFoodCents:1,monthlyCareCents:1,annualEducationCents:1,annualHealthCents:1,annualActivitiesCents:1,financeScope:'private',ownerUserKey:'user-b'}),/Familienplan nicht gefunden/);
 await assert.rejects(db.addFamilyPlan(householdId,{name:'',monthlyFoodCents:1}));
 await assert.rejects(db.deleteFamilyPlan(householdId,family.lastInsertRowId,'private','user-b'),/Familienplan nicht gefunden/);
 await db.deleteFamilyPlan(householdId,family.lastInsertRowId,'private','user-a');
 const scenario=await db.createFutureScenario(householdId,{name:'Privates Szenario',monthlyIncomeCents:250000,monthlyExpenseCents:180000,monthlyReserveCents:20000,months:12,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listFutureScenarios(householdId,'private','user-a')).some(item=>item.id===scenario.lastInsertRowId),true);
 assert.equal((await db.listFutureScenarios(householdId,'private','user-b')).some(item=>item.id===scenario.lastInsertRowId),false);
 const recurring=await db.addRecurringCost(householdId,'Synthetisches Abo',1299,5,null,'2026-11-05','private','user-a');
 assert.equal((await db.listRecurringCosts(householdId,'private','user-a')).find(item=>item.id===recurring.lastInsertRowId).name,'Synthetisches Abo');
 assert.equal((await db.listRecurringCosts(householdId,'private','user-b')).some(item=>item.id===recurring.lastInsertRowId),false);
 await db.updateRecurringCost(householdId,recurring.lastInsertRowId,'Synthetisches Abo neu',1399,5,null,'2026-11-05','private','user-a');
 assert.equal((await db.listRecurringCosts(householdId,'private','user-a')).find(item=>item.id===recurring.lastInsertRowId).name,'Synthetisches Abo neu');
 await assert.rejects(db.updateRecurringCost(householdId,recurring.lastInsertRowId,'Fremder Versuch',1,5,null,'2026-11-05','private','user-b'));
 await db.deleteRecurringCost(householdId,recurring.lastInsertRowId,'private','user-a');
 assert.equal((await db.listRecurringCosts(householdId,'private','user-a')).some(item=>item.id===recurring.lastInsertRowId),false);
 const pet=await db.createPet(householdId,{name:'Synthetik-Hund',monthlyCents:5000,quarterlyCents:3000,yearlyCents:12000,annualExtraCents:6000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listPets(householdId,'private','user-a')).find(item=>item.id===pet.lastInsertRowId).name,'Synthetik-Hund');
 assert.equal((await db.listPets(householdId,'private','user-b')).some(item=>item.id===pet.lastInsertRowId),false);
 await db.updatePet(householdId,pet.lastInsertRowId,{name:'Synthetik-Hund neu',monthlyCents:6000,quarterlyCents:3000,yearlyCents:12000,annualExtraCents:6000,financeScope:'private',ownerUserKey:'user-a'});
 assert.equal((await db.listPets(householdId,'private','user-a')).find(item=>item.id===pet.lastInsertRowId).name,'Synthetik-Hund neu');
 await assert.rejects(db.createPet(householdId,{name:'',monthlyCents:1}));
 await assert.rejects(db.updatePet(householdId,pet.lastInsertRowId,{name:'Fremder Versuch',monthlyCents:1,financeScope:'private',ownerUserKey:'user-b'}));
 await db.deletePet(householdId,pet.lastInsertRowId,'private','user-a');
 assert.equal((await db.listPets(householdId,'private','user-a')).some(item=>item.id===pet.lastInsertRowId),false);
  const savings=await db.createSavingsGoalWithTargetDate(householdId,'Private Rücklage',100000,10000,5000,'2027-12-31','private','user-a');
  assert.equal((await db.listSavingsGoals(householdId,'private','user-a')).some(item=>item.id===savings.lastInsertRowId),true);
  assert.equal((await db.listSavingsGoals(householdId,'private','user-b')).some(item=>item.id===savings.lastInsertRowId),false);
  const savingsDeposit=await db.addSavingsDeposit(householdId,savings.lastInsertRowId,500,date,'sqlite_savings_01','private','user-a');
  assert.equal((await db.listAllSavingsDeposits(householdId,'private','user-a')).some(item=>item.id===savingsDeposit),true);
  assert.equal((await db.listAllSavingsDeposits(householdId,'private','user-b')).some(item=>item.id===savingsDeposit),false);
  await assert.rejects(db.addSavingsDeposit(householdId,savings.lastInsertRowId,500,date,'sqlite_savings_02','private','user-b'),/Sparziel nicht gefunden/);
  await assert.rejects(db.reverseSavingsDeposit(householdId,savingsDeposit,'private','user-b'),/Einzahlung nicht gefunden/);
  await db.saveIncome({householdId,amountCents:13000,date,description:'Private Nutzerlohn',financeScope:'private',ownerUserKey:'user-a'});
  await db.saveExpense({householdId,amountCents:1100,date,description:'Private Nutzerausgabe',allocations:[{categoryId,amountCents:1100}],financeScope:'private',ownerUserKey:'user-a'});
  assert.equal((await db.listPlanningEntries(householdId,'private','user-a')).filter(row=>row.description?.startsWith('Private Nutzer')).length,2);
  assert.equal((await db.listPlanningEntries(householdId,'private','user-b')).some(row=>row.description?.startsWith('Private Nutzer')),false);
  const scopedReportA=await db.getPeriodReport(householdId,'custom',date,date,'private','user-a');
  const scopedReportB=await db.getPeriodReport(householdId,'custom',date,date,'private','user-b');
  assert.equal(scopedReportA.totals.find(row=>row.kind==='expense')?.cents,1100);
  assert.equal(scopedReportB.totals.find(row=>row.kind==='expense')?.cents||0,0);
  await assert.rejects(db.getPeriodReport(householdId,'custom',date,date,'unexpected','user-a'),/Auswertungsbereich/);
  await assert.rejects(db.getExpenseComparison(householdId,date,date,'equal','private','user with spaces'),/Auswertungsbereich/);
  const nextDate=new Date(Date.parse(`${date}T00:00:00Z`)+86400000).toISOString().slice(0,10);
  await db.saveExpense({householdId,amountCents:500,date:nextDate,description:'Folgetag nicht im Vergleich',allocations:[{categoryId,amountCents:500}],financeScope:'private',ownerUserKey:'user-a'});
  const scopedComparison=await db.getExpenseComparison(householdId,date,date,'equal','private','user-a');
  assert.equal(scopedComparison.current.cents,1100);
  await db.upsertBudget({householdId,categoryId,period:'month',amountCents:7000,financeScope:'private',ownerUserKey:'user-a'});
  await db.upsertBudget({householdId,categoryId,period:'month',amountCents:9000,financeScope:'shared',ownerUserKey:'user-a'});
  assert.equal((await adapter.getFirstAsync("SELECT amount_cents FROM budgets WHERE household_id=? AND category_id=? AND period=? AND finance_scope='private' AND owner_user_key='user-a'",householdId,categoryId,'month')).amount_cents,7000);
  assert.equal((await adapter.getFirstAsync("SELECT amount_cents FROM budgets WHERE household_id=? AND category_id=? AND period=? AND finance_scope='shared'",householdId,categoryId,'month')).amount_cents,9000);
  const scopedDocument=await db.addLocalDocumentWithMetadata(householdId,'synthetic-scope.pdf','application/pdf','receipt','scope-document.pdf',null,{ocrStatus:'not_requested'},'private','user-a');
  assert.equal((await db.listLocalDocuments(householdId,'private','user-a')).some(row=>row.id===scopedDocument.lastInsertRowId),true);
  assert.equal((await db.listLocalDocuments(householdId,'private','user-b')).some(row=>row.id===scopedDocument.lastInsertRowId),false);
  await assert.rejects(db.updateLocalDocumentMetadata(householdId,scopedDocument.lastInsertRowId,{ocrStatus:'confirmed'},'private','user-b'),/Dokument nicht gefunden/);
});

