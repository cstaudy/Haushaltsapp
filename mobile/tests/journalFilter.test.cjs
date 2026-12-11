// SQLite integration coverage for the visible booking-journal search and filters.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');

const root=path.join(__dirname,'..','..');
const money=fs.readFileSync(path.join(root,'mobile','src','moneyRules.js'),'utf8');
const modulePreferences=fs.readFileSync(path.join(root,'mobile','src','modulePreferences.mjs'),'utf8');
const merchantNameMatch=fs.readFileSync(path.join(root,'mobile','src','merchantNameMatch.mjs'),'utf8');
let source=fs.readFileSync(path.join(root,'mobile','src','database.js'),'utf8');
const moneyUrl='data:text/javascript;base64,'+Buffer.from(money).toString('base64');
const modulePreferencesUrl='data:text/javascript;base64,'+Buffer.from(modulePreferences).toString('base64');
const merchantNameMatchUrl='data:text/javascript;base64,'+Buffer.from(merchantNameMatch).toString('base64');
const sqlite=new DatabaseSync(':memory:');
const adapter={
 execAsync:async sql=>sqlite.exec(sql),
 runAsync:async(sql,...params)=>{const result=sqlite.prepare(sql).run(...params);return {changes:Number(result.changes),lastInsertRowId:Number(result.lastInsertRowid)}},
 getFirstAsync:async(sql,...params)=>sqlite.prepare(sql).get(...params)||null,
 getAllAsync:async(sql,...params)=>sqlite.prepare(sql).all(...params),
 withExclusiveTransactionAsync:async callback=>{sqlite.exec('BEGIN IMMEDIATE');try{const result=await callback(adapter);sqlite.exec('COMMIT');return result}catch(error){sqlite.exec('ROLLBACK');throw error}},
 withTransactionAsync:async callback=>{sqlite.exec('BEGIN');try{const result=await callback();sqlite.exec('COMMIT');return result}catch(error){sqlite.exec('ROLLBACK');throw error}}
};
source=source
 .replace("import {checkedBalanceChange} from './moneyRules';",'import {checkedBalanceChange} from '+JSON.stringify(moneyUrl)+';')
 .replace("import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from './modulePreferences.mjs';",'import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from '+JSON.stringify(modulePreferencesUrl)+';')
 .replace("import {resolveMerchantNameMatch} from './merchantNameMatch.mjs';",'import {resolveMerchantNameMatch} from '+JSON.stringify(merchantNameMatchUrl)+';')
 .replace("import * as SQLite from 'expo-sqlite';",'const SQLite=globalThis.__testSQLite;');
globalThis.__testSQLite={openDatabaseAsync:async()=>adapter};
const modulePromise=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

test('booking journal search and kind filters stay scoped and include categories',async()=>{
 const db=await modulePromise;
 await db.initDatabase();
 const householdId=(await adapter.getFirstAsync('SELECT id FROM households LIMIT 1')).id;
 const categoryId=(await adapter.getFirstAsync("SELECT id FROM categories WHERE name='Lebensmittel'")).id;
 const date='2000-02-01';
 await db.saveIncome({householdId,amountCents:10000,date,description:'Gehalt Februar'});
 const expenseId=await db.saveExpense({householdId,amountCents:2300,date,description:'Supermarkt Einkauf',allocations:[{categoryId,amountCents:2300}]});
 const privateOther=await db.saveIncome({householdId,amountCents:5000,date,description:'Fremde private Buchung',financeScope:'private',ownerUserKey:'user-2'});
 await db.voidBooking(householdId,expenseId);
 const all=await db.listBookingJournal(householdId,100,'private','local-device');
 assert.equal(all.some(row=>row.id===privateOther),false,'private entries of another owner stay hidden');
 assert.equal(all.some(row=>row.kind==='void_expense'),true);
 const categoryMatches=await db.listBookingJournal(householdId,100,'private','local-device','Lebensmittel','all');
 assert.deepEqual(categoryMatches.map(row=>row.id),[expenseId]);
 const incomeMatches=await db.listBookingJournal(householdId,100,'private','local-device','Gehalt','income');
 assert.equal(incomeMatches.length,1);
 assert.equal(incomeMatches[0].kind,'income');
 const voidMatches=await db.listBookingJournal(householdId,100,'private','local-device','supermarkt','void');
 assert.deepEqual(voidMatches.map(row=>row.id),[expenseId]);
 await assert.rejects(db.listBookingJournal(householdId,100,'private','local-device','x'.repeat(101)),/Journalfilter/);
 await assert.rejects(db.listBookingJournal(householdId,100,'private','local-device','', 'unknown'),/Journalfilter/);
});
