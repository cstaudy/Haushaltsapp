import {checkedBalanceChange} from './moneyRules';
import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from './modulePreferences.mjs';
import * as SQLite from 'expo-sqlite';
let dbPromise;
let webConfigured=false;
export const resetDbConnection=()=>{dbPromise=undefined};
export const getDb=()=>dbPromise||(dbPromise=(async()=>{if(typeof window!=='undefined'&&!webConfigured&&typeof SQLite.configureWeb==='function'){const wasmURL=window.__HAUSHALTSAPP_SQLITE_WASM_URL__;SQLite.configureWeb(wasmURL?{wasmURL}:{});webConfigured=true}return SQLite.openDatabaseAsync('haushaltsplaner.db')})());
async function withLocalTransaction(db,work){if(typeof window!=='undefined'&&typeof db.withTransactionAsync==='function')return db.withTransactionAsync(()=>work(db));if(typeof db.withExclusiveTransactionAsync==='function')return db.withExclusiveTransactionAsync(work);return work(db)}
const today=()=>new Date().toISOString().slice(0,10);
const iso=d=>d.toISOString().slice(0,10);
const FINANCE_SCOPE_TABLES=['entries','budgets','financial_accounts','recurring_costs','loans','pets','future_scenarios','savings_goals','local_documents','vehicle_plans','family_plans'];
async function ensureFinanceAccessColumns(db){
 for(const table of FINANCE_SCOPE_TABLES){
  const columns=await db.getAllAsync(`PRAGMA table_info(${table})`);
  if(!columns.some(column=>column.name==='finance_scope'))await db.execAsync(`ALTER TABLE ${table} ADD COLUMN finance_scope TEXT NOT NULL DEFAULT 'private'`);
  if(!columns.some(column=>column.name==='owner_user_key'))await db.execAsync(`ALTER TABLE ${table} ADD COLUMN owner_user_key TEXT NOT NULL DEFAULT 'local-device'`);
  const verified=await db.getAllAsync(`PRAGMA table_info(${table})`);
  if(!verified.some(column=>column.name==='finance_scope')||!verified.some(column=>column.name==='owner_user_key'))throw Error(`Finanzbereich-Migration für ${table} unvollständig`);
 }
}
async function ensureBudgetScopeSchema(db){
 const indexes=await db.getAllAsync('PRAGMA index_list(budgets)');
 let scoped=false;
 for(const index of indexes.filter(row=>Number(row.unique)===1)){
  const columns=await db.getAllAsync(`PRAGMA index_info(${String(index.name).replaceAll("'","''")})`);
  const names=columns.map(column=>column.name);
  if(names.includes('finance_scope')&&names.includes('owner_user_key')){scoped=true;break}
 }
 if(scoped)return;
 await db.execAsync("CREATE TABLE budgets_scope_new(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,category_id INTEGER NOT NULL,period TEXT NOT NULL,amount_cents INTEGER NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');INSERT INTO budgets_scope_new(id,household_id,category_id,period,amount_cents,finance_scope,owner_user_key) SELECT id,household_id,category_id,period,amount_cents,COALESCE(finance_scope,'private'),COALESCE(owner_user_key,'local-device') FROM budgets;DROP TABLE budgets;ALTER TABLE budgets_scope_new RENAME TO budgets;CREATE UNIQUE INDEX budgets_scope_unique ON budgets(household_id,category_id,period,finance_scope,CASE WHEN finance_scope='shared' THEN 'shared' ELSE owner_user_key END)");
}
async function normalizeSyntheticFinanceScope(db,householdId){
 for(const table of FINANCE_SCOPE_TABLES)await db.runAsync(`UPDATE ${table} SET finance_scope='shared',owner_user_key='synthetic-shared' WHERE household_id=?`,householdId);
 const privateAccount=await db.getFirstAsync("SELECT id FROM financial_accounts WHERE household_id=? AND name='Anna · Privatkonto'",householdId);
 if(!privateAccount)await db.runAsync("INSERT INTO financial_accounts(household_id,name,balance_cents,as_of,bank_name,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?)",householdId,'Anna · Privatkonto',120000,'2026-11-30','Synthetikbank','private','local-device');
}
const startOf=(period)=>{const d=new Date();d.setHours(0,0,0,0);if(period==='year')d.setMonth(0,1);else if(period==='month')d.setDate(1);else d.setDate(d.getDate()-({week:6,two_weeks:13,four_weeks:27}[period]||6));return iso(d)};
const endOf=()=>{const d=new Date();d.setDate(d.getDate()+1);return iso(d)};
const validReportPeriod=period=>['week','two_weeks','four_weeks','month','year','custom'].includes(period);
export async function initDatabase(){const db=await getDb();await db.execAsync(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS households(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,parent_id INTEGER);
CREATE TABLE IF NOT EXISTS merchants(id INTEGER PRIMARY KEY,name TEXT NOT NULL,country TEXT NOT NULL,UNIQUE(name,country));
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,kind TEXT NOT NULL,merchant_id INTEGER,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,description TEXT,FOREIGN KEY(household_id) REFERENCES households(id));
CREATE TABLE IF NOT EXISTS allocations(id INTEGER PRIMARY KEY,entry_id INTEGER NOT NULL,category_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,FOREIGN KEY(entry_id) REFERENCES entries(id));
CREATE TABLE IF NOT EXISTS budgets(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,category_id INTEGER NOT NULL,period TEXT NOT NULL,amount_cents INTEGER NOT NULL,UNIQUE(household_id,category_id,period));
CREATE TABLE IF NOT EXISTS financial_accounts(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,balance_cents INTEGER NOT NULL,as_of TEXT NOT NULL,FOREIGN KEY(household_id) REFERENCES households(id));
CREATE TABLE IF NOT EXISTS recurring_costs(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,amount_cents INTEGER NOT NULL,day_of_month INTEGER NOT NULL CHECK(day_of_month BETWEEN 1 AND 31),category_id INTEGER,first_due_on TEXT,FOREIGN KEY(household_id) REFERENCES households(id));
CREATE TABLE IF NOT EXISTS loans(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,remaining_cents INTEGER NOT NULL CHECK(remaining_cents>=0),monthly_payment_cents INTEGER NOT NULL CHECK(monthly_payment_cents>0),day_of_month INTEGER NOT NULL CHECK(day_of_month BETWEEN 1 AND 31),as_of TEXT NOT NULL,first_due_on TEXT,FOREIGN KEY(household_id) REFERENCES households(id));
 CREATE TABLE IF NOT EXISTS settings(household_id INTEGER PRIMARY KEY,detail TEXT NOT NULL DEFAULT 'standard');
 CREATE TABLE IF NOT EXISTS pets(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_cents INTEGER NOT NULL DEFAULT 0,quarterly_cents INTEGER NOT NULL DEFAULT 0,yearly_cents INTEGER NOT NULL DEFAULT 0,annual_extra_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,FOREIGN KEY(household_id) REFERENCES households(id));
 CREATE TABLE IF NOT EXISTS future_scenarios(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_income_cents INTEGER NOT NULL DEFAULT 0,monthly_expense_cents INTEGER NOT NULL DEFAULT 0,monthly_reserve_cents INTEGER NOT NULL DEFAULT 0,months INTEGER NOT NULL DEFAULT 12,annual_growth_bps INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,FOREIGN KEY(household_id) REFERENCES households(id));
 CREATE TABLE IF NOT EXISTS shopping_items(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,quantity TEXT NOT NULL DEFAULT '',estimated_cents INTEGER NOT NULL DEFAULT 0,purchased INTEGER NOT NULL DEFAULT 0 CHECK(purchased IN (0,1)),created_on TEXT NOT NULL,FOREIGN KEY(household_id) REFERENCES households(id));`);
if(!(await db.getAllAsync('PRAGMA table_info(financial_accounts)')).some(c=>c.name==='bank_name'))await db.execAsync("ALTER TABLE financial_accounts ADD COLUMN bank_name TEXT NOT NULL DEFAULT ''");
 await ensurePlanningTables();
 await ensureSavingsTables();
 await ensureDocumentsTable();
  await ensureFinanceAccessColumns(db);
  await ensureBudgetScopeSchema(db);
  await ensureBookingOperationTables();
 const synthetic=await db.getFirstAsync("SELECT id FROM households WHERE name='Synthetik · Mehrmonats-Haushalt' ORDER BY id LIMIT 1");
 if(synthetic)await normalizeSyntheticFinanceScope(db,synthetic.id);
if(!(await db.getFirstAsync('SELECT id FROM households LIMIT 1')))await db.runAsync('INSERT INTO households(name) VALUES(?)','Mein Haushalt');
for(const name of ["Wohnen","Lebensmittel","Haushalt & Drogerie","Mobilität","Gesundheit","Versicherungen","Kommunikation & Internet","Abonnements","Freizeit","Kleidung","Familie & Kinder","Haustiere","Kredite & Raten","Sparen & Rücklagen","Bildung & Beruf","Geschenke & Spenden"])await db.runAsync('INSERT OR IGNORE INTO categories(name,parent_id) VALUES(?,NULL)',name);
}
export async function migrateV02(){const db=await getDb();await db.runAsync("DELETE FROM categories WHERE name='Sonstiges' AND id NOT IN (SELECT category_id FROM allocations UNION SELECT category_id FROM budgets UNION SELECT category_id FROM recurring_costs) AND id NOT IN (SELECT parent_id FROM categories WHERE parent_id IS NOT NULL)");return true}
function validHouseholdId(value){return Number.isSafeInteger(value)&&value>0}
async function ensureShoppingTable(){const db=await getDb();await db.execAsync("CREATE TABLE IF NOT EXISTS shopping_items(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,quantity TEXT NOT NULL DEFAULT '',estimated_cents INTEGER NOT NULL DEFAULT 0,purchased INTEGER NOT NULL DEFAULT 0 CHECK(purchased IN (0,1)),created_on TEXT NOT NULL,FOREIGN KEY(household_id) REFERENCES households(id))");return db}
function validShoppingItem({name,quantity='',estimatedCents=0}={}){return typeof name==='string'&&name.trim().length>0&&name.trim().length<=120&&typeof quantity==='string'&&quantity.trim().length<=60&&Number.isSafeInteger(estimatedCents)&&estimatedCents>=0&&estimatedCents<=1000000000}
export async function listShoppingItems(householdId){if(!validHouseholdId(householdId))throw Error('Haushalt für Einkaufsliste ungültig');return (await ensureShoppingTable()).getAllAsync('SELECT * FROM shopping_items WHERE household_id=? ORDER BY purchased ASC,created_on DESC,id DESC',householdId)}
export async function addShoppingItem(householdId,{name,quantity='',estimatedCents=0}={}){if(!validHouseholdId(householdId)||!validShoppingItem({name,quantity,estimatedCents}))throw Error('Einkaufsartikel ungültig');const result=await (await ensureShoppingTable()).runAsync('INSERT INTO shopping_items(household_id,name,quantity,estimated_cents,purchased,created_on) VALUES(?,?,?,?,0,?)',householdId,name.trim(),quantity.trim(),estimatedCents,today());return result.lastInsertRowId}
export async function toggleShoppingItem(householdId,id,purchased){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||typeof purchased!=='boolean')throw Error('Einkaufsartikel ungültig');const result=await (await ensureShoppingTable()).runAsync('UPDATE shopping_items SET purchased=? WHERE household_id=? AND id=?',purchased?1:0,householdId,id);if(!result.changes)throw Error('Einkaufsartikel nicht gefunden')}
export async function deleteShoppingItem(householdId,id){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0)throw Error('Einkaufsartikel ungültig');const result=await (await ensureShoppingTable()).runAsync('DELETE FROM shopping_items WHERE household_id=? AND id=?',householdId,id);if(!result.changes)throw Error('Einkaufsartikel nicht gefunden')}
export async function saveIncome({householdId,amountCents,date,description,operationKey=null,financeScope='private',ownerUserKey='local-device'}){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
 if(!validHouseholdId(householdId)||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(date)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Einnahmenbetrag oder Haushalt ungültig');
 const db=await getDb();if(operationKey)await ensureIdempotencyTable();
 const signature=bookingSignature(['income',amountCents,date,description||'',financeScope,ownerUserKey]);let entryId;
 await withLocalTransaction(db,async tx=>{
  if(operationKey){const existing=await existingOperation(tx,householdId,'income',operationKey,signature);if(existing!==null){entryId=existing;return}}
  const result=await tx.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description,finance_scope,owner_user_key) VALUES(?,'income',?,?,?, ?,?)",householdId,amountCents,date,description||'',financeScope,ownerUserKey);entryId=result.lastInsertRowId;
  if(operationKey)await recordOperation(tx,householdId,'income',operationKey,signature,entryId);
 });
 return entryId;
}
export async function saveExpense({householdId,merchantId,amountCents,date,description,allocations,operationKey=null,financeScope='private',ownerUserKey='local-device'}){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
 if(!validHouseholdId(householdId)||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(date)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Ausgabenbetrag oder Haushalt ungültig');
 if(!allocations?.length||allocations.some(a=>!Number.isSafeInteger(a.amountCents)||a.amountCents<=0||!Number.isSafeInteger(a.categoryId)||a.categoryId<=0)||!Number.isSafeInteger(allocations.reduce((sum,a)=>sum+a.amountCents,0))||allocations.reduce((sum,a)=>sum+a.amountCents,0)!==amountCents)throw Error('Kategorien müssen dem Gesamtbetrag entsprechen');
 const db=await getDb();if(operationKey)await ensureIdempotencyTable();
 const signature=bookingSignature(['expense',merchantId||null,amountCents,date,description||'',allocations.map(a=>[a.categoryId,a.amountCents]),financeScope,ownerUserKey]);let entryId;
 await withLocalTransaction(db,async tx=>{
  if(operationKey){const existing=await existingOperation(tx,householdId,'expense',operationKey,signature);if(existing!==null){entryId=existing;return}}
  const result=await tx.runAsync("INSERT INTO entries(household_id,kind,merchant_id,amount_cents,booked_on,description,finance_scope,owner_user_key) VALUES(?,'expense',?,?,?,?,?,?)",householdId,merchantId||null,amountCents,date,description||'',financeScope,ownerUserKey);entryId=result.lastInsertRowId;
  for(const a of allocations)await tx.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',entryId,a.categoryId,a.amountCents);
  if(operationKey)await recordOperation(tx,householdId,'expense',operationKey,signature,entryId);
 });
 return entryId;
}
export async function upsertBudget({householdId,categoryId,period,amountCents,financeScope='private',ownerUserKey='local-device'}){if(!validHouseholdId(householdId)||!Number.isSafeInteger(categoryId)||categoryId<=0||!['week','two_weeks','four_weeks','month','year','custom'].includes(period)||!Number.isSafeInteger(amountCents)||amountCents<0||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Budgetdaten ungültig');const db=await getDb();if(!(await db.getFirstAsync('SELECT id FROM households WHERE id=?',householdId)))throw Error('Haushalt nicht gefunden');if(!(await db.getFirstAsync('SELECT id FROM categories WHERE id=?',categoryId)))throw Error('Kategorie nicht gefunden');await db.runAsync('INSERT INTO budgets(household_id,category_id,period,amount_cents,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?) ON CONFLICT DO UPDATE SET amount_cents=excluded.amount_cents',householdId,categoryId,period,amountCents,financeScope,ownerUserKey)}
export async function getExpenseComparison(householdId,start,end,comparisonMode='equal',scope='private',ownerUserKey='local-device'){return getExpenseComparisonForScope(householdId,start,end,comparisonMode,scope,ownerUserKey)}
export async function getDetailLevel(householdId){const db=await getDb();return (await db.getFirstAsync('SELECT detail FROM settings WHERE household_id=?',householdId))?.detail||'standard'}
export async function setDetailLevel(householdId,detail){const db=await getDb();await db.runAsync('INSERT INTO settings(household_id,detail) VALUES(?,?) ON CONFLICT(household_id) DO UPDATE SET detail=excluded.detail',householdId,detail)}
export function validReportDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const [y,m,d]=value.split('-').map(Number);return y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export async function getPeriodReport(householdId,period,customStart=null,customEnd=null,scope='private',ownerUserKey='local-device'){return getPeriodReportForScopeSecure(householdId,period,customStart,customEnd,scope,ownerUserKey)}
 export async function getPeriodReportForScope(householdId,period,customStart=null,customEnd=null,scope='private',ownerUserKey='local-device'){return getPeriodReportForScopeSecure(householdId,period,customStart,customEnd,scope,ownerUserKey)}
const scopeFilter=(scope,alias,ownerUserKey)=>scope==='shared'
  ? {sql:` AND ${alias}.finance_scope='shared'`,params:[]}
  : {sql:` AND ${alias}.finance_scope='private' AND (${alias}.owner_user_key=? OR ${alias}.owner_user_key='local-device' OR ${alias}.owner_user_key IS NULL)`,params:[ownerUserKey||'local-device']};
function reportRange(period,customStart,customEnd){
 let start,end;
 if(period==='custom'){if(!validReportDate(customStart)||!validReportDate(customEnd)||customStart>customEnd)throw Error('Ungültiger Auswertungszeitraum');start=customStart;const [y,m,d]=customEnd.split('-').map(Number);end=new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10)}
 else {if(!validReportPeriod(period))throw Error('Ungültiger Auswertungszeitraum');start=startOf(period);end=endOf()}
 return {start,end};
}
async function getPeriodReportForScopeSecure(householdId,period,customStart=null,customEnd=null,scope='private',ownerUserKey='local-device'){
 if(!validHouseholdId(householdId)||!validFinanceScope(scope)||!validFinanceOwner(ownerUserKey))throw Error('Auswertungsbereich ungültig');
 const {start,end}=reportRange(period,customStart,customEnd), db=await getDb();
 const entryFilter=scopeFilter(scope,'e',ownerUserKey), budgetFilter=scopeFilter(scope,'b',ownerUserKey), budgetEntryFilter=scopeFilter(scope,'e',ownerUserKey);
 const totals=await db.getAllAsync(`SELECT kind,SUM(amount_cents) cents,COUNT(*) count FROM entries e WHERE e.household_id=? AND e.booked_on>=? AND e.booked_on<?${entryFilter.sql} GROUP BY kind`,householdId,start,end,...entryFilter.params);
 const categories=await db.getAllAsync(`SELECT c.id,c.name,SUM(a.amount_cents) cents FROM entries e JOIN allocations a ON a.entry_id=e.id JOIN categories c ON c.id=a.category_id WHERE e.household_id=? AND e.booked_on>=? AND e.booked_on<? AND e.kind='expense'${entryFilter.sql} GROUP BY c.id,c.name ORDER BY cents DESC`,householdId,start,end,...entryFilter.params);
 const merchants=await db.getAllAsync(`SELECT COALESCE(m.name,'Ohne '||char(71,101,115,99,104,228,102,116)) name,SUM(e.amount_cents) cents FROM entries e LEFT JOIN merchants m ON m.id=e.merchant_id WHERE e.household_id=? AND e.booked_on>=? AND e.booked_on<? AND e.kind='expense'${entryFilter.sql} GROUP BY m.id ORDER BY cents DESC`,householdId,start,end,...entryFilter.params);
 const budgets=await db.getAllAsync(`SELECT b.id,b.amount_cents,c.name category_name,COALESCE((SELECT SUM(a.amount_cents) FROM allocations a JOIN entries e ON e.id=a.entry_id WHERE e.household_id=b.household_id AND e.kind='expense' AND a.category_id=b.category_id AND e.booked_on>=? AND e.booked_on<?${budgetEntryFilter.sql}),0) spent_cents FROM budgets b JOIN categories c ON c.id=b.category_id WHERE b.household_id=? AND b.period=?${budgetFilter.sql} ORDER BY c.name`,start,end,...budgetEntryFilter.params,householdId,period,...budgetFilter.params);
 return {start,end,totals,categories,merchants,budgets,scope,ownerUserKey};
}
export async function getExpenseComparisonForScope(householdId,start,end,comparisonMode='equal',scope='private',ownerUserKey='local-device'){
 if(!validReportDate(start)||!validReportDate(end)||start>end)throw Error('Ungültiger Vergleichszeitraum');
 const day=s=>Date.UTC(...s.split('-').map((v,i)=>i===1?Number(v)-1:Number(v)));
 const duration=Math.round((day(end)-day(start))/86400000)+1;let previousEnd=new Date(day(start)-86400000).toISOString().slice(0,10);let previousStart=new Date(day(start)-duration*86400000).toISOString().slice(0,10);
 if(comparisonMode==='calendar'){const [y,m,d]=start.split('-').map(Number);const [ey,em,ed]=end.split('-').map(Number);if(d!==1||ed!==new Date(Date.UTC(ey,em,0)).getUTCDate()||y!==ey||m!==em)throw Error('Für den Monatsvergleich bitte einen vollständigen Kalendermonat auswählen');previousStart=new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,10);previousEnd=new Date(Date.UTC(y,m-1,0)).toISOString().slice(0,10)}
 const summarize=async(from,to)=>{const report=await getPeriodReportForScope(householdId,'custom',from,to,scope,ownerUserKey);return {cents:report.totals.find(row=>row.kind==='expense')?.cents||0,count:report.totals.find(row=>row.kind==='expense')?.count||0,categories:report.categories}};
 const current=await summarize(start,end),previous=await summarize(previousStart,previousEnd);const names=[...new Set([...current.categories,...previous.categories].map(c=>c.name))].sort((a,b)=>a.localeCompare(b,'de'));
 return {start,end,previousStart,previousEnd,comparisonMode,current,previous,categories:names.map(name=>({name,currentCents:current.categories.find(c=>c.name===name)?.cents||0,previousCents:previous.categories.find(c=>c.name===name)?.cents||0}))};
}

function validFinanceScope(value){return value==='private'||value==='shared'}
function validFinanceOwner(value){return typeof value==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(value)}
function scopedAccountWhere(scope,owner){return scope==='shared'?{sql:'finance_scope=?',args:[scope]}:{sql:"finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",args:[owner]}}
export async function listFinancialAccounts(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Haushalt ungültig');const db=await getDb();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT * FROM financial_accounts WHERE household_id=? AND ${filter.sql} ORDER BY name,id`,householdId,...filter.args)}
export async function addFinancialAccount(householdId,name,balanceCents,asOf,bankName='',financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(balanceCents)||!validReportDate(asOf)||typeof bankName!=='string'||bankName.length>120)throw Error('Kontodaten ungültig');const db=await getDb();if(!(await db.getFirstAsync('SELECT id FROM households WHERE id=?',householdId)))throw Error('Haushalt nicht gefunden');return db.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of,bank_name,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?)',householdId,name.trim(),balanceCents,asOf,bankName.trim(),financeScope,ownerUserKey)}
function validRecurringScope(value){return value==='private'||value==='shared'}
function validRecurringOwner(value){return typeof value==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(value)}
export async function listRecurringCosts(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey))throw Error('Fixkosten ungültig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT r.*,c.name category_name FROM recurring_costs r LEFT JOIN categories c ON c.id=r.category_id WHERE r.household_id=? AND r.finance_scope=? ORDER BY r.day_of_month,r.name',householdId,financeScope);return db.getAllAsync("SELECT r.*,c.name category_name FROM recurring_costs r LEFT JOIN categories c ON c.id=r.category_id WHERE r.household_id=? AND r.finance_scope='private' AND (r.owner_user_key=? OR r.owner_user_key='local-device' OR r.owner_user_key IS NULL) ORDER BY r.day_of_month,r.name",householdId,ownerUserKey)}
export async function addRecurringCost(householdId,name,amountCents,dayOfMonth,categoryId,firstDueOn=null,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(amountCents)||amountCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31|| (firstDueOn!==null&&!validReportDate(firstDueOn)))throw Error('Fixkostendaten ungültig');return (await ensurePlanningTables()).runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id,first_due_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?)',householdId,name.trim(),amountCents,dayOfMonth,categoryId||null,firstDueOn,financeScope,ownerUserKey)}

export async function listLoans(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Kreditdaten ungültig');const db=await getDb();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT * FROM loans WHERE household_id=? AND ${filter.sql} ORDER BY name,id`,householdId,...filter.args)}
export async function addLoan(householdId,name,remainingCents,monthlyPaymentCents,dayOfMonth,asOf,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(remainingCents)||remainingCents<0||!Number.isSafeInteger(monthlyPaymentCents)||monthlyPaymentCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31||!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw Error('Kreditdaten ungültig');return (await getDb()).runAsync('INSERT INTO loans(household_id,name,remaining_cents,monthly_payment_cents,day_of_month,as_of,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?)',householdId,name.trim(),remainingCents,monthlyPaymentCents,dayOfMonth,asOf,financeScope,ownerUserKey)}

export async function updateFinancialAccount(householdId,id,name,balanceCents,asOf,bankName='',financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Haushalt oder Konto ungültig');if(typeof bankName!=='string'||bankName.length>120)throw Error('Bankname ungültig');if(!name?.trim()||!Number.isSafeInteger(balanceCents)||!validReportDate(asOf))throw Error('Kontodaten ungültig');const db=await ensureBalanceAdjustments();const filter=scopedAccountWhere(financeScope,ownerUserKey);await withLocalTransaction(db,async tx=>{const old=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,id,householdId,...filter.args);if(!old)throw Error('Konto nicht gefunden');if(old.balance_cents!==balanceCents)await tx.runAsync('INSERT INTO account_balance_adjustments(household_id,account_id,old_balance_cents,new_balance_cents,changed_on,note) VALUES(?,?,?,?,?,?)',householdId,id,old.balance_cents,balanceCents,asOf,'Manuelle Kontostandskorrektur');await tx.runAsync(`UPDATE financial_accounts SET name=?,balance_cents=?,as_of=?,bank_name=? WHERE id=? AND household_id=? AND ${filter.sql}`,name.trim(),balanceCents,asOf,bankName.trim(),id,householdId,...filter.args)})}
export async function updateRecurringCost(householdId,id,name,amountCents,dayOfMonth,categoryId,firstDueOn=null,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(amountCents)||amountCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31|| (firstDueOn!==null&&!validReportDate(firstDueOn)))throw Error('Fixkostendaten ungültig');const db=await ensurePlanningTables();const r=financeScope==='shared'?await db.runAsync('UPDATE recurring_costs SET name=?,amount_cents=?,day_of_month=?,category_id=?,first_due_on=? WHERE id=? AND household_id=? AND finance_scope=?',name.trim(),amountCents,dayOfMonth,categoryId||null,firstDueOn,id,householdId,financeScope):await db.runAsync("UPDATE recurring_costs SET name=?,amount_cents=?,day_of_month=?,category_id=?,first_due_on=? WHERE id=? AND household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",name.trim(),amountCents,dayOfMonth,categoryId||null,firstDueOn,id,householdId,ownerUserKey);if(!r.changes)throw Error('Fixkosten nicht gefunden')}
export async function deleteRecurringCost(householdId,id,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey))throw Error('Fixkosten ungültig');const db=await ensurePlanningTables();const r=financeScope==='shared'?await db.runAsync('DELETE FROM recurring_costs WHERE id=? AND household_id=? AND finance_scope=?',id,householdId,financeScope):await db.runAsync("DELETE FROM recurring_costs WHERE id=? AND household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",id,householdId,ownerUserKey);if(!r.changes)throw Error('Fixkosten nicht gefunden')}
export async function updateLoan(householdId,id,name,remainingCents,monthlyPaymentCents,dayOfMonth,asOf,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(remainingCents)||remainingCents<0||!Number.isSafeInteger(monthlyPaymentCents)||monthlyPaymentCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31||!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw Error('Kreditdaten ungültig');const filter=scopedAccountWhere(financeScope,ownerUserKey);const r=await (await getDb()).runAsync(`UPDATE loans SET name=?,remaining_cents=?,monthly_payment_cents=?,day_of_month=?,as_of=? WHERE id=? AND household_id=? AND ${filter.sql}`,name.trim(),remainingCents,monthlyPaymentCents,dayOfMonth,asOf,id,householdId,...filter.args);if(!r.changes)throw Error('Kredit nicht gefunden')}

export async function listCategories(){return (await getDb()).getAllAsync('SELECT id,name,parent_id FROM categories ORDER BY CASE WHEN parent_id IS NULL THEN 0 ELSE 1 END,name,id')}
export async function addCategory(name,parentId=null){const trimmed=name?.trim();if(!trimmed||trimmed.length>80||trimmed.toLocaleLowerCase('de-AT')==='sonstiges')throw Error('Bitte einen konkreten Kategorienamen (1–80 Zeichen) eingeben');const db=await getDb();if(parentId!==null){const parent=await db.getFirstAsync('SELECT id,parent_id FROM categories WHERE id=?',parentId);if(!parent||parent.parent_id!==null)throw Error('Bitte eine Hauptkategorie wählen')}const existing=await db.getFirstAsync('SELECT id FROM categories WHERE name=? AND parent_id IS ?',trimmed,parentId);if(existing)throw Error('Diese Kategorie existiert bereits');return db.runAsync('INSERT INTO categories(name,parent_id) VALUES(?,?)',trimmed,parentId)}

export async function renameCategory(id,name){const trimmed=typeof name==='string'?name.trim():'';if(!Number.isInteger(id)||id<=0||!trimmed||trimmed.length>80||trimmed.toLocaleLowerCase('de-AT')==='sonstiges')throw Error('Bitte einen konkreten Kategorienamen (1–80 Zeichen) eingeben');const db=await getDb();const current=await db.getFirstAsync('SELECT id,parent_id FROM categories WHERE id=?',id);if(!current)throw Error('Kategorie nicht gefunden');const duplicate=await db.getFirstAsync('SELECT id FROM categories WHERE name=? AND parent_id IS ? AND id<>?',trimmed,current.parent_id,id);if(duplicate)throw Error('Diese Kategorie existiert bereits');await db.runAsync('UPDATE categories SET name=? WHERE id=?',trimmed,id)}

const HOUSEHOLD_MODULE_KEYS=['accounts','loans','fixed','budgets','shopping','goals','family','pets','vehicles','subscriptions','documents','journal','analysis'];
const DEFAULT_HOME_MODULE_ENABLED={accounts:1,fixed:1,budgets:1,goals:1,journal:1,analysis:1,pets:0};
async function ensureHouseholdModulesTable(db){await db.execAsync('CREATE TABLE IF NOT EXISTS household_modules (household_id INTEGER NOT NULL, module_key TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(household_id,module_key));CREATE TABLE IF NOT EXISTS household_module_preferences (household_id INTEGER NOT NULL, user_key TEXT NOT NULL, module_key TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), position INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(household_id,user_key,module_key))');const columns=await db.getAllAsync('PRAGMA table_info(household_modules)');if(!columns.some(column=>column.name==='position')){await db.execAsync('ALTER TABLE household_modules ADD COLUMN position INTEGER NOT NULL DEFAULT 0');const rows=await db.getAllAsync('SELECT household_id,module_key FROM household_modules ORDER BY household_id,module_key');for(const row of rows){const position=Math.max(0,HOUSEHOLD_MODULE_KEYS.indexOf(row.module_key));await db.runAsync('UPDATE household_modules SET position=? WHERE household_id=? AND module_key=?',position,row.household_id,row.module_key)}}}
async function prepareModuleScope(db,householdId,userKey){const scope=modulePreferenceScope(householdId,userKey);await ensureHouseholdModulesTable(db);if(scope.userKey==='local-device'){const count=await db.getFirstAsync('SELECT COUNT(*) count FROM household_module_preferences WHERE household_id=? AND user_key=?',scope.householdId,scope.userKey);if(Number(count?.count||0)===0){const legacy=await db.getAllAsync('SELECT module_key,enabled,position FROM household_modules WHERE household_id=? ORDER BY position,module_key',scope.householdId);for(const row of mergeLegacyModuleRows([],legacy,scope.userKey))await db.runAsync('INSERT OR IGNORE INTO household_module_preferences(household_id,user_key,module_key,enabled,position) VALUES(?,?,?,?,?)',scope.householdId,scope.userKey,row.module_key,row.enabled,row.position);if(legacy.length)await db.runAsync('DELETE FROM household_modules WHERE household_id=?',scope.householdId)}}return scope}
export async function listEnabledModules(householdId,userKey='local-device'){const db=await getDb();const scope=await prepareModuleScope(db,householdId,userKey);return db.getAllAsync('SELECT module_key,enabled,position FROM household_module_preferences WHERE household_id=? AND user_key=? ORDER BY position,module_key',scope.householdId,scope.userKey)}
export async function setModuleEnabled(householdId,moduleKey,enabled,userKey='local-device'){if(!HOUSEHOLD_MODULE_KEYS.includes(moduleKey))throw Error('Unbekannter Bereich');const db=await getDb();const scope=await prepareModuleScope(db,householdId,userKey);const existing=await db.getFirstAsync('SELECT position FROM household_module_preferences WHERE household_id=? AND user_key=? AND module_key=?',scope.householdId,scope.userKey,moduleKey);const position=existing?.position??((await db.getFirstAsync('SELECT COALESCE(MAX(position),-1)+1 position FROM household_module_preferences WHERE household_id=? AND user_key=?',scope.householdId,scope.userKey))?.position||0);await db.runAsync('INSERT INTO household_module_preferences(household_id,user_key,module_key,enabled,position) VALUES(?,?,?,?,?) ON CONFLICT(household_id,user_key,module_key) DO UPDATE SET enabled=excluded.enabled',scope.householdId,scope.userKey,moduleKey,enabled?1:0,position)}
export async function setModuleOrder(householdId,order,userKey='local-device'){if(!Array.isArray(order)||new Set(order).size!==order.length||order.some(key=>!HOUSEHOLD_MODULE_KEYS.includes(key)))throw Error('Ungültige Modulreihenfolge');const db=await getDb();const scope=await prepareModuleScope(db,householdId,userKey);for(const [position,moduleKey] of order.entries())await db.runAsync('INSERT INTO household_module_preferences(household_id,user_key,module_key,enabled,position) VALUES(?,?,?,?,?) ON CONFLICT(household_id,user_key,module_key) DO UPDATE SET position=excluded.position',scope.householdId,scope.userKey,moduleKey,DEFAULT_HOME_MODULE_ENABLED[moduleKey]??1,position)}
export async function resetModulePreferences(householdId,userKey='local-device'){const db=await getDb();const scope=await prepareModuleScope(db,householdId,userKey);await db.runAsync('DELETE FROM household_module_preferences WHERE household_id=? AND user_key=?',scope.householdId,scope.userKey)}

export async function ensureLoanDetails(){const db=await getDb();for(const [name,type] of [['term_months','INTEGER'],['annual_interest_percent','REAL'],['start_date','TEXT'],['first_due_on','TEXT']]){try{await db.execAsync('ALTER TABLE loans ADD COLUMN '+name+' '+type)}catch(e){if(!String(e.message).includes('duplicate column name'))throw e}}}
export async function saveLoanDetails(householdId,id,termMonths,interestPercent,startDate,firstDueOn=null,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Kreditbereich ungültig');if(termMonths!==null&&(!Number.isInteger(termMonths)||termMonths<1||termMonths>600))throw Error('Laufzeit muss 1 bis 600 Monate betragen');if(interestPercent!==null&&(!Number.isFinite(interestPercent)||interestPercent<0||interestPercent>100))throw Error('Zinssatz ungültig');if(startDate!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(startDate))throw Error('Startdatum ungültig');if(firstDueOn!==null&&!validReportDate(firstDueOn))throw Error('Erste Fälligkeit ungültig');await ensureLoanDetails();const filter=scopedAccountWhere(financeScope,ownerUserKey);const r=await (await getDb()).runAsync(`UPDATE loans SET term_months=?,annual_interest_percent=?,start_date=?,first_due_on=? WHERE id=? AND household_id=? AND ${filter.sql}`,termMonths,interestPercent,startDate,firstDueOn,id,householdId,...filter.args);if(!r.changes)throw Error('Kredit nicht gefunden')}

export async function getJointPlan(householdId){const db=await getDb();await db.execAsync("CREATE TABLE IF NOT EXISTS joint_plan (household_id INTEGER PRIMARY KEY, my_contribution_cents INTEGER NOT NULL DEFAULT 0, partner_contribution_cents INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS joint_plan_budgets (household_id INTEGER NOT NULL, category TEXT NOT NULL, amount_cents INTEGER NOT NULL, PRIMARY KEY(household_id,category))");const plan=await db.getFirstAsync('SELECT * FROM joint_plan WHERE household_id=?',householdId);const budgets=await db.getAllAsync('SELECT category,amount_cents FROM joint_plan_budgets WHERE household_id=? ORDER BY category',householdId);return {myContributionCents:plan?.my_contribution_cents||0,partnerContributionCents:plan?.partner_contribution_cents||0,budgets}}
export async function saveJointContributions(householdId,mine,partner){if(![mine,partner].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Beiträge ungültig');await getJointPlan(householdId);return (await getDb()).runAsync('INSERT INTO joint_plan(household_id,my_contribution_cents,partner_contribution_cents) VALUES(?,?,?) ON CONFLICT(household_id) DO UPDATE SET my_contribution_cents=excluded.my_contribution_cents,partner_contribution_cents=excluded.partner_contribution_cents',householdId,mine,partner)}
export async function saveJointBudget(householdId,category,cents){const name=category?.trim();if(!name||name.length>80||!Number.isSafeInteger(cents)||cents<0)throw Error('Budget ungültig');await getJointPlan(householdId);return (await getDb()).runAsync('INSERT INTO joint_plan_budgets(household_id,category,amount_cents) VALUES(?,?,?) ON CONFLICT(household_id,category) DO UPDATE SET amount_cents=excluded.amount_cents',householdId,name,cents)}
export async function deleteJointBudget(householdId,category){await getJointPlan(householdId);return (await getDb()).runAsync('DELETE FROM joint_plan_budgets WHERE household_id=? AND category=?',householdId,category)}


// Sparziele: ausschließlich eingezahlte Beträge; keine Depotbewertung oder Konsumausgabe.
let savingsSchemaPromise=null;
async function ensureSavingsTables(){
 if(savingsSchemaPromise)return savingsSchemaPromise;
 const pending=(async()=>{
  const db=await getDb();
  await db.execAsync("CREATE TABLE IF NOT EXISTS savings_goals(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,target_cents INTEGER NOT NULL DEFAULT 0,opening_cents INTEGER NOT NULL DEFAULT 0,monthly_plan_cents INTEGER NOT NULL DEFAULT 0,target_date TEXT,created_on TEXT NOT NULL);CREATE TABLE IF NOT EXISTS savings_deposits(id INTEGER PRIMARY KEY,goal_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,FOREIGN KEY(goal_id) REFERENCES savings_goals(id))");
  const goalColumns=await db.getAllAsync("PRAGMA table_info(savings_goals)");
  if(!goalColumns.some(x=>x.name==='target_date'))await db.execAsync("ALTER TABLE savings_goals ADD COLUMN target_date TEXT");
  const cols=await db.getAllAsync("PRAGMA table_info(savings_deposits)");
  if(!cols.some(x=>x.name==='source_account_id')){
   await db.execAsync("ALTER TABLE savings_deposits ADD COLUMN source_account_id INTEGER");
  }
  // Migration erst als erfolgreich betrachten, wenn das erforderliche Feld existiert.
  const verified=await db.getAllAsync("PRAGMA table_info(savings_deposits)");
  if(!verified.some(x=>x.name==='source_account_id'))throw Error('Sparziel-Migration unvollständig');
  return db;
 })();
 savingsSchemaPromise=pending;
 try{return await pending}catch(error){
  if(savingsSchemaPromise===pending)savingsSchemaPromise=null;
  throw error;
 }
}
export async function listSavingsGoals(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Sparziel ungültig');const db=await ensureSavingsTables();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT g.*,COALESCE((SELECT SUM(d.amount_cents) FROM savings_deposits d WHERE d.goal_id=g.id),0) deposited_cents FROM savings_goals g WHERE g.household_id=? AND ${filter.sql.replaceAll('finance_scope','g.finance_scope').replaceAll('owner_user_key','g.owner_user_key')} ORDER BY g.id DESC`,householdId,...filter.args)}
export async function createSavingsGoalWithTargetDate(householdId,name,targetCents,openingCents,monthlyPlanCents,targetDate=null,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||name.trim().length>100||![targetCents,openingCents,monthlyPlanCents].every(n=>Number.isSafeInteger(n)&&n>=0)||(targetDate!==null&&!validReportDate(targetDate)))throw Error('Sparziel ungueltig');const db=await ensureSavingsTables();return db.runAsync("INSERT INTO savings_goals(household_id,name,target_cents,opening_cents,monthly_plan_cents,target_date,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,date('now'),?,?)",householdId,name.trim(),targetCents,openingCents,monthlyPlanCents,targetDate,financeScope,ownerUserKey)}
export async function createSavingsGoal(householdId,name,targetCents,openingCents,monthlyPlanCents,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||name.trim().length>100||![targetCents,openingCents,monthlyPlanCents].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Sparziel prüfen');const db=await ensureSavingsTables();return db.runAsync("INSERT INTO savings_goals(household_id,name,target_cents,opening_cents,monthly_plan_cents,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,date('now'),?,?)",householdId,name.trim(),targetCents,openingCents,monthlyPlanCents,financeScope,ownerUserKey)}
// Auch manuelle Sparzieleinzahlungen können mit einem stabilen Vorgangsschlüssel wiederholt werden.
// Schlüssel und Einzahlung werden in derselben SQLite-Transaktion gespeichert.
export async function addSavingsDeposit(householdId,goalId,amountCents,bookedOn,operationKey=null,financeScope='private',ownerUserKey='local-device'){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
  if(!Number.isSafeInteger(householdId)||householdId<=0||!Number.isSafeInteger(goalId)||goalId<=0||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(bookedOn)||!['private','shared'].includes(financeScope)||typeof ownerUserKey!=='string'||!/^[A-Za-z0-9._:-]{1,120}$/.test(ownerUserKey))throw Error('Einzahlung prüfen');
 const db=await ensureSavingsTables();
 if(operationKey)await ensureIdempotencyTable();
  const signature=bookingSignature([goalId,amountCents,bookedOn,financeScope,ownerUserKey]);
 let depositId;
 await withLocalTransaction(db,async tx=>{
  if(operationKey){
   const existing=await existingOperation(tx,householdId,'savings_manual',operationKey,signature);
   if(existing!==null){depositId=existing;return}
  }
   const filter=financeScope==='shared'?{sql:'finance_scope=?',args:[financeScope]}:{sql:"finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",args:[ownerUserKey]};const goal=await tx.getFirstAsync(`SELECT id FROM savings_goals WHERE id=? AND household_id=? AND ${filter.sql}`,goalId,householdId,...filter.args);
  if(!goal)throw Error('Sparziel nicht gefunden');
  const deposit=await tx.runAsync('INSERT INTO savings_deposits(goal_id,amount_cents,booked_on) VALUES(?,?,?)',goalId,amountCents,bookedOn);
  depositId=deposit.lastInsertRowId;
  if(operationKey)await recordOperation(tx,householdId,'savings_manual',operationKey,signature,depositId);
 });
 return depositId;
}
export async function listSavingsDeposits(householdId,goalId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Sparziel ungültig');const db=await ensureSavingsTables();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT d.* FROM savings_deposits d JOIN savings_goals g ON g.id=d.goal_id WHERE g.household_id=? AND g.id=? AND ${filter.sql.replaceAll('finance_scope','g.finance_scope').replaceAll('owner_user_key','g.owner_user_key')} ORDER BY d.booked_on DESC,d.id DESC`,householdId,goalId,...filter.args)}


// Optionaler Transfer aus einem lokal geführten Konto in ein Sparziel.
// Transaktion stellt sicher, dass Kontostand und Einzahlung nur gemeinsam geändert werden.
// Optionaler stabiler Vorgangsschlüssel schützt Wiederholungen nach verlorenem Antwortsignal.
// Ohne Schlüssel bleibt das alte Verhalten aus Kompatibilitätsgründen erhalten.
export async function transferToSavingsGoal(householdId,accountId,goalId,amountCents,bookedOn,operationKey=null,financeScope='private',ownerUserKey='local-device'){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
  if(!Number.isSafeInteger(householdId)||householdId<=0||!Number.isSafeInteger(accountId)||accountId<=0||!Number.isSafeInteger(goalId)||goalId<=0||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(bookedOn)||!['private','shared'].includes(financeScope)||typeof ownerUserKey!=='string'||!/^[A-Za-z0-9._:-]{1,120}$/.test(ownerUserKey))throw Error('Übertrag prüfen');
 const db=await ensureSavingsTables();
 if(operationKey)await ensureIdempotencyTable();
  const signature=bookingSignature([accountId,goalId,amountCents,bookedOn,financeScope,ownerUserKey]);
 let depositId;
 await withLocalTransaction(db,async tx=>{
  if(operationKey){
   const existing=await existingOperation(tx,householdId,'savings_transfer',operationKey,signature);
   if(existing!==null){depositId=existing;return}
  }
   const filter=financeScope==='shared'?{sql:'finance_scope=?',args:[financeScope]}:{sql:"finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",args:[ownerUserKey]};const account=await tx.getFirstAsync(`SELECT id,balance_cents FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,accountId,householdId,...filter.args);
   const goal=await tx.getFirstAsync(`SELECT id FROM savings_goals WHERE id=? AND household_id=? AND ${filter.sql}`,goalId,householdId,...filter.args);
  if(!account||!goal)throw Error('Konto oder Sparziel nicht gefunden');
  const nextBalance=checkedBalanceChange(account.balance_cents,amountCents,'out');
  if(nextBalance<0)throw Error('Übertrag würde das Quellkonto ins Minus bringen. Bitte Kontostand prüfen; Überziehung wird hier nicht automatisch erlaubt.');
   const updated=await tx.runAsync(`UPDATE financial_accounts SET balance_cents=balance_cents-?,as_of=? WHERE id=? AND household_id=? AND balance_cents>=? AND ${filter.sql}`,amountCents,bookedOn,accountId,householdId,amountCents,...filter.args);
  if(updated.changes!==1)throw Error('Kontostand konnte nicht aktualisiert werden');
  const deposit=await tx.runAsync('INSERT INTO savings_deposits(goal_id,amount_cents,booked_on,source_account_id) VALUES(?,?,?,?)',goalId,amountCents,bookedOn,accountId);
  depositId=deposit.lastInsertRowId;
  if(operationKey)await recordOperation(tx,householdId,'savings_transfer',operationKey,signature,depositId);
 });
 return depositId;
}

// Nur vollständige Rücknahme; bei Kontoüberträgen wird der Betrag atomar zurückgebucht.
export async function reverseSavingsDeposit(householdId,depositId,financeScope='private',ownerUserKey='local-device'){
  if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Sparziel ungültig');
 const db=await ensureSavingsTables();
 await withLocalTransaction(db,async tx=>{
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const d=await tx.getFirstAsync(`SELECT d.id,d.amount_cents,d.source_account_id FROM savings_deposits d JOIN savings_goals g ON g.id=d.goal_id WHERE d.id=? AND g.household_id=? AND ${filter.sql.replaceAll('finance_scope','g.finance_scope').replaceAll('owner_user_key','g.owner_user_key')}`,depositId,householdId,...filter.args);
  if(!d)throw Error('Einzahlung nicht gefunden');
  if(d.source_account_id!=null){
    const account=await tx.getFirstAsync(`SELECT id FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,d.source_account_id,householdId,...filter.args);
   if(!account)throw Error('Quellkonto fehlt; Rücknahme nicht möglich');
    const balance=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,d.source_account_id,householdId,...filter.args);
   checkedBalanceChange(balance.balance_cents,d.amount_cents,'in');
    await tx.runAsync(`UPDATE financial_accounts SET balance_cents=balance_cents+? WHERE id=? AND household_id=? AND ${filter.sql}`,d.amount_cents,d.source_account_id,householdId,...filter.args);
  }
  const result=await tx.runAsync('DELETE FROM savings_deposits WHERE id=?',depositId);
  if(result.changes!==1)throw Error('Einzahlung konnte nicht zurückgenommen werden');
 });
}

export async function listAllSavingsDeposits(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Sparziel ungültig');const db=await ensureSavingsTables();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT d.*,g.name goal_name,g.finance_scope,g.owner_user_key,a.name source_name FROM savings_deposits d JOIN savings_goals g ON g.id=d.goal_id LEFT JOIN financial_accounts a ON a.id=d.source_account_id WHERE g.household_id=? AND ${filter.sql.replaceAll('finance_scope','g.finance_scope').replaceAll('owner_user_key','g.owner_user_key')} ORDER BY d.booked_on DESC,d.id DESC`,householdId,...filter.args)}


// Dokument-Metadaten; Dateiinhalte werden im privaten App-Dateiverzeichnis gespeichert.
async function ensureDocumentsTable(){const db=await getDb();await db.execAsync("CREATE TABLE IF NOT EXISTS local_documents(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,mime_type TEXT NOT NULL,document_type TEXT NOT NULL,relative_path TEXT NOT NULL,created_on TEXT NOT NULL,entry_id INTEGER,document_date TEXT,amount_cents INTEGER,category TEXT,counterparty TEXT,ocr_text TEXT,ocr_status TEXT NOT NULL DEFAULT 'not_requested',sha256 TEXT,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device')");const columns=await db.getAllAsync('PRAGMA table_info(local_documents)');for(const [name,type] of [['document_date','TEXT'],['amount_cents','INTEGER'],['category','TEXT'],['counterparty','TEXT'],['ocr_text','TEXT'],['ocr_status',"TEXT NOT NULL DEFAULT 'not_requested'"],['sha256','TEXT'],['finance_scope',"TEXT NOT NULL DEFAULT 'private'"],['owner_user_key',"TEXT NOT NULL DEFAULT 'local-device'"]])if(!columns.some(column=>column.name===name))await db.execAsync(`ALTER TABLE local_documents ADD COLUMN ${name} ${type}`);return db}
export async function listLocalDocuments(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokumentenbereich ungültig');const db=await ensureDocumentsTable();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT * FROM local_documents WHERE household_id=? AND ${filter.sql} ORDER BY id DESC`,householdId,...filter.args)}
function normalizeDocumentMetadata(metadata={}){const value=metadata||{};const documentDate=value.documentDate??null;const amountCents=value.amountCents??null;const category=value.category??null;const counterparty=value.counterparty??null;const ocrText=value.ocrText??null;const ocrStatus=value.ocrStatus??'not_requested';const sha256=value.sha256??null;if(documentDate!==null&&!validReportDate(documentDate)||amountCents!==null&&(!Number.isSafeInteger(amountCents)||amountCents<0)||category!==null&&(!String(category).trim()||String(category).length>80)||counterparty!==null&&(!String(counterparty).trim()||String(counterparty).length>160)||ocrText!==null&&(typeof ocrText!=='string'||ocrText.length>20000)||!['not_requested','draft','confirmed','unavailable'].includes(ocrStatus)||sha256!==null&&!/^[0-9a-f]{64}$/.test(sha256))throw Error('Dokumentmetadaten ungueltig');return {documentDate,amountCents,category:category===null?null:String(category).trim(),counterparty:counterparty===null?null:String(counterparty).trim(),ocrText,ocrStatus,sha256}}
export async function addLocalDocumentWithMetadata(householdId,name,mimeType,documentType,relativePath,entryId=null,metadata={},financeScope='private',ownerUserKey='local-device'){if(!name?.trim()||!relativePath?.trim()||!['application/pdf','image/jpeg','image/png'].includes(mimeType)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokument ungueltig');const db=await ensureDocumentsTable();if(entryId!=null){const filter=scopedAccountWhere(financeScope,ownerUserKey);const entry=await db.getFirstAsync(`SELECT id FROM entries WHERE id=? AND household_id=? AND ${filter.sql}`,entryId,householdId,...filter.args);if(!entry)throw Error('Buchung nicht gefunden')}const m=normalizeDocumentMetadata(metadata);return db.runAsync("INSERT INTO local_documents(household_id,name,mime_type,document_type,relative_path,created_on,entry_id,document_date,amount_cents,category,counterparty,ocr_text,ocr_status,sha256,finance_scope,owner_user_key) VALUES(?,?,?,?,?,date('now'),?,?,?,?,?,?,?,?,?,?)",householdId,name.trim(),mimeType,documentType,relativePath,entryId,m.documentDate,m.amountCents,m.category,m.counterparty,m.ocrText,m.ocrStatus,m.sha256,financeScope,ownerUserKey)}
export async function updateLocalDocumentMetadata(householdId,id,metadata={},financeScope='private',ownerUserKey='local-device'){if(!Number.isSafeInteger(id)||id<=0||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokument ungultig');const db=await ensureDocumentsTable();const m=normalizeDocumentMetadata(metadata);const filter=scopedAccountWhere(financeScope,ownerUserKey);const result=await db.runAsync(`UPDATE local_documents SET document_date=?,amount_cents=?,category=?,counterparty=?,ocr_text=?,ocr_status=?,sha256=? WHERE household_id=? AND id=? AND ${filter.sql}`,m.documentDate,m.amountCents,m.category,m.counterparty,m.ocrText,m.ocrStatus,m.sha256,householdId,id,...filter.args);if(!result.changes)throw Error('Dokument nicht gefunden')}
export async function addLocalDocument(householdId,name,mimeType,documentType,relativePath,entryId=null,financeScope='private',ownerUserKey='local-device'){if(!name?.trim()||!relativePath?.trim()||!['application/pdf','image/jpeg','image/png'].includes(mimeType)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokument ungültig');const db=await ensureDocumentsTable();if(entryId!=null){const filter=scopedAccountWhere(financeScope,ownerUserKey);const entry=await db.getFirstAsync(`SELECT id FROM entries WHERE id=? AND household_id=? AND ${filter.sql}`,entryId,householdId,...filter.args);if(!entry)throw Error('Buchung nicht gefunden')}return db.runAsync("INSERT INTO local_documents(household_id,name,mime_type,document_type,relative_path,created_on,entry_id,finance_scope,owner_user_key) VALUES(?,?,?,?,?,date('now'),?,?,?)",householdId,name.trim(),mimeType,documentType,relativePath,entryId,financeScope,ownerUserKey)}
export async function deleteLocalDocument(householdId,id,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokumentenbereich ungültig');const db=await ensureDocumentsTable();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.runAsync(`DELETE FROM local_documents WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,id,...filter.args)}
export async function listReceiptExpenses(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Dokumentenbereich ungültig');const db=await getDb();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT id,booked_on,amount_cents,description FROM entries WHERE household_id=? AND kind='expense' AND ${filter.sql} ORDER BY booked_on DESC,id DESC LIMIT 40`,householdId,...filter.args)}


// Eine Ausgabe und genau ein Beleg-Datensatz in derselben SQLite-Transaktion.
export async function saveExpenseWithReceipt({householdId,merchantId,amountCents,date,description,allocations,receipt,operationKey=null,financeScope='private',ownerUserKey='local-device'}){
  if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
  if(!validHouseholdId(householdId)||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(date)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Ausgabenbetrag oder Datum ungültig');
 if(!allocations?.length||allocations.some(a=>!Number.isSafeInteger(a.amountCents)||a.amountCents<=0||!Number.isSafeInteger(a.categoryId)||a.categoryId<=0)||!Number.isSafeInteger(allocations.reduce((sum,a)=>sum+a.amountCents,0))||allocations.reduce((sum,a)=>sum+a.amountCents,0)!==amountCents)throw Error('Kategorien müssen dem Gesamtbetrag entsprechen');
 if(!receipt?.name?.trim()||!receipt?.relativePath?.trim()||!['application/pdf','image/jpeg','image/png'].includes(receipt.mimeType))throw Error('Beleg ungültig');
  const db=await ensureDocumentsTable();if(operationKey)await ensureIdempotencyTable();
  const signature=bookingSignature(['expense_receipt',merchantId||null,amountCents,date,description||'',allocations.map(a=>[a.categoryId,a.amountCents]),receipt.name.trim(),receipt.mimeType,receipt.relativePath,financeScope,ownerUserKey]);let entryId;
  await withLocalTransaction(db,async tx=>{
    if(operationKey){const existing=await existingOperation(tx,householdId,'expense_receipt',operationKey,signature);if(existing!==null){entryId=existing;return}}
    const result=await tx.runAsync("INSERT INTO entries(household_id,kind,merchant_id,amount_cents,booked_on,description,finance_scope,owner_user_key) VALUES(?,'expense',?,?,?,?,?,?)",householdId,merchantId||null,amountCents,date,description||'',financeScope,ownerUserKey);entryId=result.lastInsertRowId;
    for(const a of allocations)await tx.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',entryId,a.categoryId,a.amountCents);
    await tx.runAsync("INSERT INTO local_documents(household_id,name,mime_type,document_type,relative_path,created_on,entry_id,finance_scope,owner_user_key) VALUES(?,?,?,?,?,date('now'),?,?,?)",householdId,receipt.name.trim(),receipt.mimeType,'receipt',receipt.relativePath,entryId,financeScope,ownerUserKey);
    if(operationKey)await recordOperation(tx,householdId,'expense_receipt',operationKey,signature,entryId);
  });
  return entryId;
 }


// Buchungsjournal: Stornierte Buchungen bleiben nachvollziehbar, zählen aber nicht in Berichten.
export async function listBookingJournal(householdId,limit=100,financeScope='private',ownerUserKey='local-device',query='',kind='all'){
 if(!Number.isInteger(limit)||limit<1||limit>500)throw Error('Ungültige Anzahl');
  if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsbereich ungültig');
 const db=await ensureDocumentsTable();
  if(typeof query!=='string'||query.length>100||!['all','income','expense','void'].includes(kind))throw Error('Journalfilter ungültig');
  const filter=scopedAccountWhere(financeScope,ownerUserKey);
  const search=query.trim(),pattern=`%${search}%`,kindSql=kind==='all'?'':kind==='void'?" AND e.kind LIKE 'void_%'":' AND e.kind=?',searchSql=search?" AND (COALESCE(e.description,'') LIKE ? COLLATE NOCASE OR COALESCE(m.name,'') LIKE ? COLLATE NOCASE OR EXISTS (SELECT 1 FROM allocations ax JOIN categories cx ON cx.id=ax.category_id WHERE ax.entry_id=e.id AND cx.name LIKE ? COLLATE NOCASE))":'';
  const kindArgs=kind==='all'||kind==='void'?[]:[kind],searchArgs=search?[pattern,pattern,pattern]:[];
  return db.getAllAsync(`SELECT e.id,e.kind,e.amount_cents,e.booked_on,e.description,e.finance_scope,e.owner_user_key,m.name merchant_name,COALESCE((SELECT GROUP_CONCAT(c.name, ', ') FROM allocations a JOIN categories c ON c.id=a.category_id WHERE a.entry_id=e.id),'') category_names,(SELECT COUNT(*) FROM local_documents d WHERE d.entry_id=e.id AND d.household_id=e.household_id) receipt_count FROM entries e LEFT JOIN merchants m ON m.id=e.merchant_id WHERE e.household_id=? AND ${filter.sql}${kindSql}${searchSql} ORDER BY e.booked_on DESC,e.id DESC LIMIT ?`,householdId,...filter.args,...kindArgs,...searchArgs,limit);
}
export async function voidBooking(householdId,entryId,financeScope='private',ownerUserKey='local-device'){
  if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsbereich ungültig');
 const db=await ensureAccountBookingTable();
 await withLocalTransaction(db,async tx=>{
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const entry=await tx.getFirstAsync(`SELECT id,kind FROM entries WHERE id=? AND household_id=? AND ${filter.sql}`,entryId,householdId,...filter.args);
  if(!entry)throw Error('Buchung nicht gefunden');
  if(!['expense','income'].includes(entry.kind))throw Error('Buchung wurde bereits storniert oder kann nicht storniert werden');
  const linked=await tx.getFirstAsync('SELECT entry_id FROM account_booking_links WHERE entry_id=? AND household_id=?',entryId,householdId);
  if(linked)throw Error('Kontogebundene Buchung muss über die Kontostornierung rückgängig gemacht werden');
   const result=await tx.runAsync(`UPDATE entries SET kind=? WHERE id=? AND household_id=? AND kind=? AND ${filter.sql}`,'void_'+entry.kind,entryId,householdId,entry.kind,...filter.args);
  if(result.changes!==1)throw Error('Stornierung konnte nicht abgeschlossen werden');
 });
}


// Wiederholbare Buchungsvorgänge: Schlüssel und unvollständige UI-Entwürfe
// bleiben lokal erhalten, damit ein Prozessabbruch keinen neuen Vorgang erzeugt.
async function ensureBookingOperationTables(){const db=await getDb();await db.execAsync("CREATE TABLE IF NOT EXISTS booking_operation_keys(household_id INTEGER NOT NULL,operation_type TEXT NOT NULL,operation_key TEXT NOT NULL,payload_signature TEXT NOT NULL,result_id INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(household_id,operation_type,operation_key));CREATE TABLE IF NOT EXISTS booking_operation_drafts(operation_key TEXT PRIMARY KEY,household_id INTEGER NOT NULL,finance_scope TEXT NOT NULL,owner_user_key TEXT NOT NULL,payload_json TEXT NOT NULL,receipt_name TEXT,receipt_mime_type TEXT,receipt_relative_path TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");return db}
async function ensureIdempotencyTable(){return ensureBookingOperationTables()}
function validOperationKey(key){return typeof key==='string'&&/^[a-zA-Z0-9_-]{12,100}$/.test(key)}
function bookingSignature(values){return JSON.stringify(values)}
async function existingOperation(tx,householdId,type,key,signature){const row=await tx.getFirstAsync('SELECT result_id,payload_signature FROM booking_operation_keys WHERE household_id=? AND operation_type=? AND operation_key=?',householdId,type,key);if(row&&row.payload_signature!==signature)throw Error('Vorgangsschlüssel wurde für andere Daten verwendet');return row?.result_id??null}
async function recordOperation(tx,householdId,type,key,signature,resultId){await tx.runAsync('INSERT INTO booking_operation_keys(household_id,operation_type,operation_key,payload_signature,result_id) VALUES(?,?,?,?,?)',householdId,type,key,signature,resultId)}
function validDraftReceipt(receipt){return receipt===null||receipt===undefined||(typeof receipt==='object'&&typeof receipt.name==='string'&&receipt.name.trim().length>0&&receipt.name.trim().length<=240&&['application/pdf','image/jpeg','image/png'].includes(receipt.mimeType)&&typeof receipt.relativePath==='string'&&/^[0-9]+_[0-9]+_[a-z0-9]{6,40}\.(?:pdf|jpg|png)$/.test(receipt.relativePath))}
export async function saveBookingOperationDraft({householdId,operationKey,payload,receipt=null,financeScope='private',ownerUserKey='local-device'}){
 if(!validHouseholdId(householdId)||!validOperationKey(operationKey)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!payload||typeof payload!=='object'||Array.isArray(payload)||!validDraftReceipt(receipt))throw Error('Buchungsvorbereitung ungültig');
 const payloadJson=JSON.stringify(payload);if(payloadJson.length>20000)throw Error('Buchungsvorbereitung zu groß');
 const db=await ensureBookingOperationTables();await db.runAsync("INSERT INTO booking_operation_drafts(operation_key,household_id,finance_scope,owner_user_key,payload_json,receipt_name,receipt_mime_type,receipt_relative_path) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(operation_key) DO UPDATE SET household_id=excluded.household_id,finance_scope=excluded.finance_scope,owner_user_key=excluded.owner_user_key,payload_json=excluded.payload_json,receipt_name=excluded.receipt_name,receipt_mime_type=excluded.receipt_mime_type,receipt_relative_path=excluded.receipt_relative_path,created_at=CURRENT_TIMESTAMP",operationKey,householdId,financeScope,ownerUserKey,payloadJson,receipt?.name?.trim()||null,receipt?.mimeType||null,receipt?.relativePath||null);return operationKey;
}
export async function listBookingOperationDrafts(householdId,financeScope='private',ownerUserKey='local-device'){
 if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsvorbereitung ungültig');
 const db=await ensureBookingOperationTables();const rows=await db.getAllAsync('SELECT * FROM booking_operation_drafts WHERE household_id=? AND finance_scope=? AND owner_user_key=? ORDER BY created_at DESC,operation_key DESC',householdId,financeScope,ownerUserKey);
 return rows.map(row=>{let payload;try{payload=JSON.parse(row.payload_json)}catch(_e){throw Error('Buchungsvorbereitung ist beschädigt')};return {...row,payload,receipt:row.receipt_relative_path?{name:row.receipt_name,mimeType:row.receipt_mime_type,relativePath:row.receipt_relative_path}:null}});
}
export async function clearBookingOperationDraft(operationKey){if(!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');const db=await ensureBookingOperationTables();await db.runAsync('DELETE FROM booking_operation_drafts WHERE operation_key=?',operationKey)}
// Optionales Kontojournal. Alte Buchungen ohne Kontozuordnung bleiben unverändert.
async function ensureAccountBookingTable(){const db=await ensureDocumentsTable();await ensureIdempotencyTable();await db.execAsync("CREATE TABLE IF NOT EXISTS account_booking_links(entry_id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,account_id INTEGER NOT NULL,delta_cents INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,voided_at TEXT)");return db}
export async function saveAccountLinkedBooking({householdId,accountId,kind,amountCents,date,description,merchantId,categoryId,receipt=null,operationKey=null,financeScope='private',ownerUserKey='local-device'}){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
  if(!Number.isSafeInteger(householdId)||householdId<=0||!Number.isSafeInteger(accountId)||accountId<=0||!['income','expense'].includes(kind)||!Number.isSafeInteger(amountCents)||amountCents<=0||!validReportDate(date)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsdaten ungültig');
 if(kind==='expense'&&(!Number.isSafeInteger(categoryId)||categoryId<=0))throw Error('Bitte eine gültige Kategorie wählen');
 if(receipt&&(!receipt.name?.trim()||!receipt.relativePath?.trim()||!['application/pdf','image/jpeg','image/png'].includes(receipt.mimeType)))throw Error('Beleg ungültig');
 const db=await ensureAccountBookingTable();let entryId;
  const signature=bookingSignature([accountId,kind,amountCents,date,description||'',merchantId||null,categoryId||null,receipt?.relativePath||null,financeScope,ownerUserKey]);
 await withLocalTransaction(db,async(tx)=>{
  if(operationKey){const existing=await existingOperation(tx,householdId,'account_booking',operationKey,signature);if(existing!==null){entryId=existing;return}}
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const account=await tx.getFirstAsync(`SELECT id,balance_cents FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,accountId,householdId,...filter.args);
  if(!account)throw Error('Konto nicht gefunden');
  const delta=kind==='income'?amountCents:-amountCents;
  const next=checkedBalanceChange(account.balance_cents,amountCents,kind==='income'?'in':'out');
  const entry=await tx.runAsync("INSERT INTO entries(household_id,kind,merchant_id,amount_cents,booked_on,description,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?)",householdId,kind,kind==='expense'?(merchantId||null):null,amountCents,date,description||'',financeScope,ownerUserKey);
  entryId=entry.lastInsertRowId;
  if(kind==='expense')await tx.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',entryId,categoryId,amountCents);
  if(receipt)await tx.runAsync("INSERT INTO local_documents(household_id,name,mime_type,document_type,relative_path,created_on,entry_id,finance_scope,owner_user_key) VALUES(?,?,?,?,?,date('now'),?,?,?)",householdId,receipt.name.trim(),receipt.mimeType,'receipt',receipt.relativePath,entryId,financeScope,ownerUserKey);
  await tx.runAsync('INSERT INTO account_booking_links(entry_id,household_id,account_id,delta_cents) VALUES(?,?,?,?)',entryId,householdId,accountId,delta);
   const update=await tx.runAsync(`UPDATE financial_accounts SET balance_cents=?,as_of=? WHERE id=? AND household_id=? AND ${filter.sql}`,next,date,accountId,householdId,...filter.args);
  if(update.changes!==1)throw Error('Kontostand konnte nicht aktualisiert werden');
  if(operationKey)await recordOperation(tx,householdId,'account_booking',operationKey,signature,entryId);
 });
 return entryId;
}
export async function listAccountBookingLinks(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsbereich ungültig');const db=await ensureAccountBookingTable();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT l.*,a.name account_name FROM account_booking_links l LEFT JOIN financial_accounts a ON a.id=l.account_id WHERE l.household_id=? AND ${filter.sql.replaceAll('finance_scope','a.finance_scope').replaceAll('owner_user_key','a.owner_user_key')}`,householdId,...filter.args)}
export async function voidAccountLinkedBooking(householdId,entryId,financeScope='private',ownerUserKey='local-device'){
 if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsbereich ungueltig');
 const db=await ensureAccountBookingTable();
 await withLocalTransaction(db,async tx=>{
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const entry=await tx.getFirstAsync(`SELECT id,kind FROM entries WHERE id=? AND household_id=? AND ${filter.sql}`,entryId,householdId,...filter.args);
  if(!entry||!['income','expense'].includes(entry.kind))throw Error('Buchung bereits storniert oder nicht vorhanden');
   const link=await tx.getFirstAsync(`SELECT l.* FROM account_booking_links l JOIN financial_accounts a ON a.id=l.account_id WHERE l.entry_id=? AND l.household_id=? AND l.voided_at IS NULL AND ${filter.sql.replaceAll('finance_scope','a.finance_scope').replaceAll('owner_user_key','a.owner_user_key')}`,entryId,householdId,...filter.args);
  if(!link)throw Error('Keine aktive Kontobuchung gefunden');
   const account=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE id=? AND household_id=? AND ${filter.sql}`,link.account_id,householdId,...filter.args);
  if(!account)throw Error('Konto nicht gefunden');
  const next=checkedBalanceChange(account.balance_cents,Math.abs(link.delta_cents),link.delta_cents>0?'out':'in');
   const a=await tx.runAsync(`UPDATE financial_accounts SET balance_cents=? WHERE id=? AND household_id=? AND ${filter.sql}`,next,link.account_id,householdId,...filter.args);
  const l=await tx.runAsync('UPDATE account_booking_links SET voided_at=CURRENT_TIMESTAMP WHERE entry_id=? AND voided_at IS NULL',entryId);
  const e=await tx.runAsync(`UPDATE entries SET kind=? WHERE id=? AND household_id=? AND kind=? AND ${filter.sql}`,'void_'+entry.kind,entryId,householdId,entry.kind,...filter.args);
  if(a.changes!==1||l.changes!==1||e.changes!==1)throw Error('Stornierung unvollständig');
 });
}


// Kontoumbuchungen sind keine Einnahmen oder Konsumausgaben.
async function ensureAccountTransferTable(){const db=await ensureAccountBookingTable();await db.execAsync("CREATE TABLE IF NOT EXISTS account_transfers(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,from_account_id INTEGER NOT NULL,to_account_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',voided_at TEXT)");return db}
export async function transferBetweenAccounts(householdId,fromId,toId,amountCents,bookedOn,note='',operationKey=null,financeScope='private',ownerUserKey='local-device'){
 if(operationKey!==null&&!validOperationKey(operationKey))throw Error('Ungültiger Vorgangsschlüssel');
  if(!Number.isSafeInteger(householdId)||householdId<=0||!Number.isSafeInteger(fromId)||fromId<=0||!Number.isSafeInteger(toId)||toId<=0||!Number.isSafeInteger(amountCents)||amountCents<=0||fromId===toId||!validReportDate(bookedOn)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Ungültige Umbuchung');
 const db=await ensureAccountTransferTable();let transferId;
  const signature=bookingSignature([fromId,toId,amountCents,bookedOn,String(note||'').slice(0,500),financeScope,ownerUserKey]);
 await withLocalTransaction(db,async(tx)=>{
  if(operationKey){const existing=await existingOperation(tx,householdId,'transfer',operationKey,signature);if(existing!==null){transferId=existing;return}}
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const from=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,fromId,...filter.args);
   const to=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,toId,...filter.args);
  if(!from||!to)throw Error('Quell- oder Zielkonto nicht gefunden');
  const nextFrom=checkedBalanceChange(from.balance_cents,amountCents,'out');
  const nextTo=checkedBalanceChange(to.balance_cents,amountCents,'in');
   await tx.runAsync(`UPDATE financial_accounts SET balance_cents=?,as_of=? WHERE id=? AND household_id=? AND ${filter.sql}`,nextFrom,bookedOn,fromId,householdId,...filter.args);
   await tx.runAsync(`UPDATE financial_accounts SET balance_cents=?,as_of=? WHERE id=? AND household_id=? AND ${filter.sql}`,nextTo,bookedOn,toId,householdId,...filter.args);
  const result=await tx.runAsync('INSERT INTO account_transfers(household_id,from_account_id,to_account_id,amount_cents,booked_on,note) VALUES(?,?,?,?,?,?)',householdId,fromId,toId,amountCents,bookedOn,String(note||'').slice(0,500));
  transferId=result.lastInsertRowId;
  if(operationKey)await recordOperation(tx,householdId,'transfer',operationKey,signature,transferId);
 });
 return transferId;
}
export async function listAccountTransfers(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Umbuchungsbereich ungültig');const db=await ensureAccountTransferTable();const filter=scopedAccountWhere(financeScope,ownerUserKey);const sql=filter.sql.replaceAll('finance_scope','f.finance_scope').replaceAll('owner_user_key','f.owner_user_key');return db.getAllAsync(`SELECT t.*,f.name from_name,z.name to_name FROM account_transfers t JOIN financial_accounts f ON f.id=t.from_account_id JOIN financial_accounts z ON z.id=t.to_account_id WHERE t.household_id=? AND ${sql} AND ${filter.sql.replaceAll('finance_scope','z.finance_scope').replaceAll('owner_user_key','z.owner_user_key')} ORDER BY t.booked_on DESC,t.id DESC LIMIT 100`,householdId,...filter.args,...filter.args)}
export async function reverseAccountTransfer(householdId,transferId,financeScope='private',ownerUserKey='local-device'){
 const db=await ensureAccountTransferTable();
 await withLocalTransaction(db,async tx=>{
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const t=await tx.getFirstAsync(`SELECT t.* FROM account_transfers t JOIN financial_accounts f ON f.id=t.from_account_id JOIN financial_accounts z ON z.id=t.to_account_id WHERE t.household_id=? AND t.id=? AND t.voided_at IS NULL AND ${filter.sql.replaceAll('finance_scope','f.finance_scope').replaceAll('owner_user_key','f.owner_user_key')} AND ${filter.sql.replaceAll('finance_scope','z.finance_scope').replaceAll('owner_user_key','z.owner_user_key')}`,householdId,transferId,...filter.args,...filter.args);
  if(!t)throw Error('Umbuchung nicht vorhanden oder bereits storniert');
   const from=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,t.from_account_id,...filter.args);
   const to=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,t.to_account_id,...filter.args);
  if(!from||!to)throw Error('Konto nicht gefunden');
  const nextFrom=checkedBalanceChange(from.balance_cents,t.amount_cents,'in');
  const nextTo=checkedBalanceChange(to.balance_cents,t.amount_cents,'out');
   await tx.runAsync(`UPDATE financial_accounts SET balance_cents=? WHERE household_id=? AND id=? AND ${filter.sql}`,nextFrom,householdId,t.from_account_id,...filter.args);
   await tx.runAsync(`UPDATE financial_accounts SET balance_cents=? WHERE household_id=? AND id=? AND ${filter.sql}`,nextTo,householdId,t.to_account_id,...filter.args);
  const r=await tx.runAsync('UPDATE account_transfers SET voided_at=CURRENT_TIMESTAMP WHERE household_id=? AND id=? AND voided_at IS NULL',householdId,transferId);
  if(r.changes!==1)throw Error('Stornierung fehlgeschlagen');
 });
}


// Revisionsspur für manuelle Kontostandskorrekturen; ohne künstliche Einnahme/Ausgabe.
async function ensureBalanceAdjustments(){const db=await ensureAccountTransferTable();await db.execAsync("CREATE TABLE IF NOT EXISTS account_balance_adjustments(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,account_id INTEGER NOT NULL,old_balance_cents INTEGER NOT NULL,new_balance_cents INTEGER NOT NULL,changed_on TEXT NOT NULL,note TEXT NOT NULL DEFAULT '')");return db}
export async function reconcileAccountBalance(householdId,accountId,newBalanceCents,changedOn,note='',financeScope='private',ownerUserKey='local-device'){
  if(!validHouseholdId(householdId)||!Number.isSafeInteger(accountId)||accountId<=0||!Number.isSafeInteger(newBalanceCents)||!validReportDate(changedOn)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Kontostand, Konto oder Haushalt ungültig');
 const db=await ensureBalanceAdjustments();
 await withLocalTransaction(db,async tx=>{
   const filter=scopedAccountWhere(financeScope,ownerUserKey);const old=await tx.getFirstAsync(`SELECT balance_cents FROM financial_accounts WHERE household_id=? AND id=? AND ${filter.sql}`,householdId,accountId,...filter.args);
  if(!old)throw Error('Konto nicht gefunden');
  if(old.balance_cents===newBalanceCents)throw Error('Kontostand ist bereits identisch');
  await tx.runAsync('INSERT INTO account_balance_adjustments(household_id,account_id,old_balance_cents,new_balance_cents,changed_on,note) VALUES(?,?,?,?,?,?)',householdId,accountId,old.balance_cents,newBalanceCents,changedOn,String(note||'').slice(0,500));
   await tx.runAsync(`UPDATE financial_accounts SET balance_cents=?,as_of=? WHERE household_id=? AND id=? AND ${filter.sql}`,newBalanceCents,changedOn,householdId,accountId,...filter.args);
 });
}
export async function listBalanceAdjustments(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Kontobereich ungültig');const db=await ensureBalanceAdjustments();const filter=scopedAccountWhere(financeScope,ownerUserKey);return db.getAllAsync(`SELECT x.*,a.name account_name FROM account_balance_adjustments x JOIN financial_accounts a ON a.id=x.account_id WHERE x.household_id=? AND ${filter.sql.replaceAll('finance_scope','a.finance_scope').replaceAll('owner_user_key','a.owner_user_key')} ORDER BY x.id DESC LIMIT 100`,householdId,...filter.args)}


// Lokaler, vollständig getrennter Beispielhaushalt: kein Login, keine echten Bankdaten.
// Planungserweiterungen: bestehende monatliche Fixkosten bleiben kompatibel;
// neue periodische Plaene und Szenarien werden getrennt und atomar gespeichert.
let planningSchemaPromise=null;
async function ensurePlanningTables(){
 if(planningSchemaPromise)return planningSchemaPromise;
 const pending=(async()=>{
  const db=await getDb();
  await db.execAsync("CREATE TABLE IF NOT EXISTS pets(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_cents INTEGER NOT NULL DEFAULT 0,quarterly_cents INTEGER NOT NULL DEFAULT 0,yearly_cents INTEGER NOT NULL DEFAULT 0,annual_extra_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL);CREATE TABLE IF NOT EXISTS future_scenarios(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,monthly_income_cents INTEGER NOT NULL DEFAULT 0,monthly_expense_cents INTEGER NOT NULL DEFAULT 0,monthly_reserve_cents INTEGER NOT NULL DEFAULT 0,months INTEGER NOT NULL DEFAULT 12,annual_growth_bps INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL);CREATE TABLE IF NOT EXISTS vehicle_plans(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,vehicle_type TEXT NOT NULL DEFAULT 'car',monthly_fuel_cents INTEGER NOT NULL DEFAULT 0,annual_insurance_cents INTEGER NOT NULL DEFAULT 0,annual_tax_cents INTEGER NOT NULL DEFAULT 0,annual_maintenance_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device');CREATE TABLE IF NOT EXISTS family_plans(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,member_type TEXT NOT NULL DEFAULT 'child',monthly_food_cents INTEGER NOT NULL DEFAULT 0,monthly_care_cents INTEGER NOT NULL DEFAULT 0,annual_education_cents INTEGER NOT NULL DEFAULT 0,annual_health_cents INTEGER NOT NULL DEFAULT 0,annual_activities_cents INTEGER NOT NULL DEFAULT 0,created_on TEXT NOT NULL,finance_scope TEXT NOT NULL DEFAULT 'private',owner_user_key TEXT NOT NULL DEFAULT 'local-device')");
  const columns=await db.getAllAsync('PRAGMA table_info(recurring_costs)');
  for(const [name,type] of [['interval_months','INTEGER NOT NULL DEFAULT 1'],['annual_extra_cents','INTEGER NOT NULL DEFAULT 0'],['first_due_on','TEXT']])if(!columns.some(column=>column.name===name))await db.execAsync(`ALTER TABLE recurring_costs ADD COLUMN ${name} ${type}`);
  const verified=await db.getAllAsync('PRAGMA table_info(recurring_costs)');
  if(!verified.some(column=>column.name==='interval_months')||!verified.some(column=>column.name==='annual_extra_cents')||!verified.some(column=>column.name==='first_due_on'))throw Error('Planungsmigration unvollstaendig');
  return db;
 })();
 planningSchemaPromise=pending;
 try{return await pending}catch(error){if(planningSchemaPromise===pending)planningSchemaPromise=null;throw error}
}
const validRecurringInterval=value=>[1,3,12].includes(value);
export async function listRecurringPlans(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey))throw Error('Kostenplan ungültig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT r.*,c.name category_name FROM recurring_costs r LEFT JOIN categories c ON c.id=r.category_id WHERE r.household_id=? AND r.finance_scope=? ORDER BY r.day_of_month,r.name',householdId,financeScope);return db.getAllAsync("SELECT r.*,c.name category_name FROM recurring_costs r LEFT JOIN categories c ON c.id=r.category_id WHERE r.household_id=? AND r.finance_scope='private' AND (r.owner_user_key=? OR r.owner_user_key='local-device' OR r.owner_user_key IS NULL) ORDER BY r.day_of_month,r.name",householdId,ownerUserKey)}
export async function addRecurringPlan(householdId,{name,amountCents,dayOfMonth=1,categoryId=null,intervalMonths=1,annualExtraCents=0,firstDueOn=null,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(amountCents)||amountCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31||!validRecurringInterval(intervalMonths)||!Number.isSafeInteger(annualExtraCents)||annualExtraCents<0||(firstDueOn!==null&&!validReportDate(firstDueOn)))throw Error('Periodischer Kostenplan ungueltig');return (await ensurePlanningTables()).runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id,interval_months,annual_extra_cents,first_due_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?,?,?)',householdId,name.trim(),amountCents,dayOfMonth,categoryId||null,intervalMonths,annualExtraCents,firstDueOn,financeScope,ownerUserKey)}
export async function updateRecurringPlan(householdId,id,values){const {name,amountCents,dayOfMonth=1,categoryId=null,intervalMonths=1,annualExtraCents=0,firstDueOn=null,financeScope='private',ownerUserKey='local-device'}=values||{};if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validRecurringScope(financeScope)||!validRecurringOwner(ownerUserKey)||!name?.trim()||!Number.isSafeInteger(amountCents)||amountCents<=0||!Number.isInteger(dayOfMonth)||dayOfMonth<1||dayOfMonth>31||!validRecurringInterval(intervalMonths)||!Number.isSafeInteger(annualExtraCents)||annualExtraCents<0||(firstDueOn!==null&&!validReportDate(firstDueOn)))throw Error('Periodischer Kostenplan ungueltig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('UPDATE recurring_costs SET name=?,amount_cents=?,day_of_month=?,category_id=?,interval_months=?,annual_extra_cents=?,first_due_on=? WHERE id=? AND household_id=? AND finance_scope=?',name.trim(),amountCents,dayOfMonth,categoryId||null,intervalMonths,annualExtraCents,firstDueOn,id,householdId,financeScope):await db.runAsync("UPDATE recurring_costs SET name=?,amount_cents=?,day_of_month=?,category_id=?,interval_months=?,annual_extra_cents=?,first_due_on=? WHERE id=? AND household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",name.trim(),amountCents,dayOfMonth,categoryId||null,intervalMonths,annualExtraCents,firstDueOn,id,householdId,ownerUserKey);if(!result.changes)throw Error('Kostenplan nicht gefunden')}
function validPetScope(value){return value==='private'||value==='shared'}
function validPetOwner(value){return typeof value==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(value)}
function validPetValues({name,monthlyCents=0,quarterlyCents=0,yearlyCents=0,annualExtraCents=0}={}){return typeof name==='string'&&name.trim().length>0&&name.trim().length<=80&&[monthlyCents,quarterlyCents,yearlyCents,annualExtraCents].every(value=>Number.isSafeInteger(value)&&value>=0)&&monthlyCents+quarterlyCents+yearlyCents+annualExtraCents>0}
export async function listPets(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validPetScope(financeScope)||!validPetOwner(ownerUserKey))throw Error('Haustierplanung ungueltig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT * FROM pets WHERE household_id=? AND finance_scope=? ORDER BY name,id',householdId,financeScope);return db.getAllAsync("SELECT * FROM pets WHERE household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL) ORDER BY name,id",householdId,ownerUserKey)}
export async function createPet(householdId,{name,monthlyCents=0,quarterlyCents=0,yearlyCents=0,annualExtraCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!validPetScope(financeScope)||!validPetOwner(ownerUserKey)||!validPetValues({name,monthlyCents,quarterlyCents,yearlyCents,annualExtraCents}))throw Error('Haustierkosten ungueltig');return (await ensurePlanningTables()).runAsync('INSERT INTO pets(household_id,name,monthly_cents,quarterly_cents,yearly_cents,annual_extra_cents,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?,?)',householdId,name.trim(),monthlyCents,quarterlyCents,yearlyCents,annualExtraCents,today(),financeScope,ownerUserKey)}
export async function updatePet(householdId,id,{name,monthlyCents=0,quarterlyCents=0,yearlyCents=0,annualExtraCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validPetScope(financeScope)||!validPetOwner(ownerUserKey)||!validPetValues({name,monthlyCents,quarterlyCents,yearlyCents,annualExtraCents}))throw Error('Haustierkosten ungueltig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('UPDATE pets SET name=?,monthly_cents=?,quarterly_cents=?,yearly_cents=?,annual_extra_cents=? WHERE household_id=? AND id=? AND finance_scope=?',name.trim(),monthlyCents,quarterlyCents,yearlyCents,annualExtraCents,householdId,id,financeScope):await db.runAsync("UPDATE pets SET name=?,monthly_cents=?,quarterly_cents=?,yearly_cents=?,annual_extra_cents=? WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",name.trim(),monthlyCents,quarterlyCents,yearlyCents,annualExtraCents,householdId,id,ownerUserKey);if(!result.changes)throw Error('Haustier nicht gefunden')}
export async function deletePet(householdId,id,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validPetScope(financeScope)||!validPetOwner(ownerUserKey))throw Error('Haustier ungueltig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('DELETE FROM pets WHERE household_id=? AND id=? AND finance_scope=?',householdId,id,financeScope):await db.runAsync("DELETE FROM pets WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",householdId,id,ownerUserKey);if(!result.changes)throw Error('Haustier nicht gefunden')}
function validVehicleScope(value){return value==='private'||value==='shared'}
function validVehicleOwner(value){return typeof value==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(value)}
function validVehicleValues({name,vehicleType='car',monthlyFuelCents=0,annualInsuranceCents=0,annualTaxCents=0,annualMaintenanceCents=0}={}){return typeof name==='string'&&name.trim().length>0&&name.trim().length<=80&&['car','motorcycle','bicycle','public_transport','other'].includes(vehicleType)&&[monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents].every(value=>Number.isSafeInteger(value)&&value>=0)&&monthlyFuelCents*12+annualInsuranceCents+annualTaxCents+annualMaintenanceCents>0}
export async function listVehiclePlans(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey))throw Error('Fahrzeugplanung ungültig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT * FROM vehicle_plans WHERE household_id=? AND finance_scope=? ORDER BY name,id',householdId,financeScope);return db.getAllAsync("SELECT * FROM vehicle_plans WHERE household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL) ORDER BY name,id",householdId,ownerUserKey)}
export async function addVehiclePlan(householdId,{name,vehicleType='car',monthlyFuelCents=0,annualInsuranceCents=0,annualTaxCents=0,annualMaintenanceCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey)||!validVehicleValues({name,vehicleType,monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents}))throw Error('Fahrzeugplanung ungültig');return (await ensurePlanningTables()).runAsync('INSERT INTO vehicle_plans(household_id,name,vehicle_type,monthly_fuel_cents,annual_insurance_cents,annual_tax_cents,annual_maintenance_cents,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?,?,?)',householdId,name.trim(),vehicleType,monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents,today(),financeScope,ownerUserKey)}
export async function updateVehiclePlan(householdId,id,{name,vehicleType='car',monthlyFuelCents=0,annualInsuranceCents=0,annualTaxCents=0,annualMaintenanceCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey)||!validVehicleValues({name,vehicleType,monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents}))throw Error('Fahrzeugplanung ungültig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('UPDATE vehicle_plans SET name=?,vehicle_type=?,monthly_fuel_cents=?,annual_insurance_cents=?,annual_tax_cents=?,annual_maintenance_cents=? WHERE household_id=? AND id=? AND finance_scope=?',name.trim(),vehicleType,monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents,householdId,id,financeScope):await db.runAsync("UPDATE vehicle_plans SET name=?,vehicle_type=?,monthly_fuel_cents=?,annual_insurance_cents=?,annual_tax_cents=?,annual_maintenance_cents=? WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",name.trim(),vehicleType,monthlyFuelCents,annualInsuranceCents,annualTaxCents,annualMaintenanceCents,householdId,id,ownerUserKey);if(!result.changes)throw Error('Fahrzeugplan nicht gefunden')}
export async function deleteVehiclePlan(householdId,id,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey))throw Error('Fahrzeugplanung ungültig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('DELETE FROM vehicle_plans WHERE household_id=? AND id=? AND finance_scope=?',householdId,id,financeScope):await db.runAsync("DELETE FROM vehicle_plans WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",householdId,id,ownerUserKey);if(!result.changes)throw Error('Fahrzeugplan nicht gefunden')}
function validFamilyValues({name,memberType='child',monthlyFoodCents=0,monthlyCareCents=0,annualEducationCents=0,annualHealthCents=0,annualActivitiesCents=0}={}){return typeof name==='string'&&name.trim().length>0&&name.trim().length<=80&&['child','adult','other'].includes(memberType)&&[monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents].every(value=>Number.isSafeInteger(value)&&value>=0)&&((monthlyFoodCents+monthlyCareCents)*12+annualEducationCents+annualHealthCents+annualActivitiesCents)>0}
export async function listFamilyPlans(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey))throw Error('Familienplanung ungültig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT * FROM family_plans WHERE household_id=? AND finance_scope=? ORDER BY name,id',householdId,financeScope);return db.getAllAsync("SELECT * FROM family_plans WHERE household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL) ORDER BY name,id",householdId,ownerUserKey)}
export async function addFamilyPlan(householdId,{name,memberType='child',monthlyFoodCents=0,monthlyCareCents=0,annualEducationCents=0,annualHealthCents=0,annualActivitiesCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey)||!validFamilyValues({name,memberType,monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents}))throw Error('Familienplanung ungültig');return (await ensurePlanningTables()).runAsync('INSERT INTO family_plans(household_id,name,member_type,monthly_food_cents,monthly_care_cents,annual_education_cents,annual_health_cents,annual_activities_cents,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?,?,?,?)',householdId,name.trim(),memberType,monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents,today(),financeScope,ownerUserKey)}
export async function updateFamilyPlan(householdId,id,{name,memberType='child',monthlyFoodCents=0,monthlyCareCents=0,annualEducationCents=0,annualHealthCents=0,annualActivitiesCents=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey)||!validFamilyValues({name,memberType,monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents}))throw Error('Familienplanung ungültig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('UPDATE family_plans SET name=?,member_type=?,monthly_food_cents=?,monthly_care_cents=?,annual_education_cents=?,annual_health_cents=?,annual_activities_cents=? WHERE household_id=? AND id=? AND finance_scope=?',name.trim(),memberType,monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents,householdId,id,financeScope):await db.runAsync("UPDATE family_plans SET name=?,member_type=?,monthly_food_cents=?,monthly_care_cents=?,annual_education_cents=?,annual_health_cents=?,annual_activities_cents=? WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",name.trim(),memberType,monthlyFoodCents,monthlyCareCents,annualEducationCents,annualHealthCents,annualActivitiesCents,householdId,id,ownerUserKey);if(!result.changes)throw Error('Familienplan nicht gefunden')}
export async function deleteFamilyPlan(householdId,id,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!Number.isSafeInteger(id)||id<=0||!validVehicleScope(financeScope)||!validVehicleOwner(ownerUserKey))throw Error('Familienplanung ungültig');const db=await ensurePlanningTables();const result=financeScope==='shared'?await db.runAsync('DELETE FROM family_plans WHERE household_id=? AND id=? AND finance_scope=?',householdId,id,financeScope):await db.runAsync("DELETE FROM family_plans WHERE household_id=? AND id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL)",householdId,id,ownerUserKey);if(!result.changes)throw Error('Familienplan nicht gefunden')}
export async function listFutureScenarios(householdId,financeScope='private',ownerUserKey='local-device'){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Zukunftsszenario ungültig');const db=await ensurePlanningTables();if(financeScope==='shared')return db.getAllAsync('SELECT * FROM future_scenarios WHERE household_id=? AND finance_scope=? ORDER BY id DESC',householdId,financeScope);return db.getAllAsync("SELECT * FROM future_scenarios WHERE household_id=? AND finance_scope='private' AND (owner_user_key=? OR owner_user_key='local-device' OR owner_user_key IS NULL) ORDER BY id DESC",householdId,ownerUserKey)}
export async function createFutureScenario(householdId,{name,monthlyIncomeCents=0,monthlyExpenseCents=0,monthlyReserveCents=0,months=12,annualGrowthBps=0,financeScope='private',ownerUserKey='local-device'}={}){if(!validHouseholdId(householdId)||!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey)||!name?.trim()||name.trim().length>100||![monthlyIncomeCents,monthlyExpenseCents,monthlyReserveCents].every(value=>Number.isSafeInteger(value)&&value>=0)||!Number.isInteger(months)||months<1||months>600||!Number.isInteger(annualGrowthBps)||annualGrowthBps<-10000||annualGrowthBps>100000)throw Error('Zukunftsszenario ungueltig');return (await ensurePlanningTables()).runAsync('INSERT INTO future_scenarios(household_id,name,monthly_income_cents,monthly_expense_cents,monthly_reserve_cents,months,annual_growth_bps,created_on,finance_scope,owner_user_key) VALUES(?,?,?,?,?,?,?,?,?,?)',householdId,name.trim(),monthlyIncomeCents,monthlyExpenseCents,monthlyReserveCents,months,annualGrowthBps,today(),financeScope,ownerUserKey)}
export async function listPlanningEntries(householdId,financeScope='private',ownerUserKey='local-device'){if(!validFinanceScope(financeScope)||!validFinanceOwner(ownerUserKey))throw Error('Buchungsbereich ungültig');const filter=scopedAccountWhere(financeScope,ownerUserKey);return (await getDb()).getAllAsync(`SELECT id,household_id,booked_on,kind,amount_cents,description,finance_scope,owner_user_key FROM entries WHERE household_id=? AND kind IN ('income','expense') AND ${filter.sql} ORDER BY booked_on,id`,householdId,...filter.args)}

export async function ensureDemoHousehold(){
 const db=await getDb();let id;
 await withLocalTransaction(db,async tx=>{
  const found=await tx.getFirstAsync("SELECT id FROM households WHERE name='Demo · Beispielhaushalt' ORDER BY id LIMIT 1");
  if(found){id=found.id;return}
  const h=await tx.runAsync("INSERT INTO households(name) VALUES('Demo · Beispielhaushalt')");id=h.lastInsertRowId;
  await tx.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of) VALUES(?,?,?,?)',id,'Demo-Girokonto',185430,today());
  await tx.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of) VALUES(?,?,?,?)',id,'Demo-Sparkonto',350000,today());
  const categories=await tx.getAllAsync("SELECT id,name FROM categories WHERE name IN ('Lebensmittel','Wohnen','Mobilität')");const categoryId=Object.fromEntries(categories.map(x=>[x.name,x.id]));
  for(const [label,amount,category] of [['Supermarkt',4850,'Lebensmittel'],['Miete',79000,'Wohnen'],['Öffis',3650,'Mobilität']]){
   const e=await tx.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description) VALUES(?,'expense',?,?,?)",id,amount,today(),'Demo: '+label);
   if(categoryId[category])await tx.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',e.lastInsertRowId,categoryId[category],amount);
  }
  await tx.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description) VALUES(?,'income',?,?,?)",id,250000,today(),'Demo: Gehalt');
  if(categoryId['Lebensmittel'])await tx.runAsync('INSERT INTO budgets(household_id,category_id,period,amount_cents) VALUES(?,?,?,?)',id,categoryId['Lebensmittel'],'month',30000);
  await tx.runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id) VALUES(?,?,?,?,?)',id,'Demo: Miete',79000,1,categoryId['Wohnen']||null);
 });
 return id;
}

export async function ensureSyntheticMultiMonthHousehold(){
 const db=await getDb();let id;
 await ensurePlanningTables();
 await withLocalTransaction(db,async tx=>{
  const found=await tx.getFirstAsync("SELECT id FROM households WHERE name='Synthetik · Mehrmonats-Haushalt' ORDER BY id LIMIT 1");
  if(found){
   id=found.id;
   // Keep existing user data untouched. A previous interrupted demo setup may
   // have left only the household row; in that case complete the fixture once.
   const existing=await tx.getFirstAsync(`SELECT
     (SELECT COUNT(*) FROM financial_accounts WHERE household_id=?) AS accounts,
     (SELECT COUNT(*) FROM entries WHERE household_id=?) AS entries,
     (SELECT COUNT(*) FROM recurring_costs WHERE household_id=?) AS recurring,
     (SELECT COUNT(*) FROM loans WHERE household_id=?) AS loans,
     (SELECT COUNT(*) FROM savings_goals WHERE household_id=?) AS savings`,id,id,id,id,id);
   if(Object.values(existing||{}).some(value=>Number(value)>0))return;
  }else{
   const h=await tx.runAsync("INSERT INTO households(name) VALUES('Synthetik · Mehrmonats-Haushalt')");id=h.lastInsertRowId;
  }
  await tx.execAsync("CREATE TABLE IF NOT EXISTS savings_goals(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,name TEXT NOT NULL,target_cents INTEGER NOT NULL DEFAULT 0,opening_cents INTEGER NOT NULL DEFAULT 0,monthly_plan_cents INTEGER NOT NULL DEFAULT 0,target_date TEXT,created_on TEXT NOT NULL);CREATE TABLE IF NOT EXISTS savings_deposits(id INTEGER PRIMARY KEY,goal_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,source_account_id INTEGER)");
  const categories=await tx.getAllAsync("SELECT id,name FROM categories WHERE name IN ('Lebensmittel','Wohnen','Mobilität','Haustiere','Abonnements','Sparen & Rücklagen','Kredite & Raten')");
  const categoryId=Object.fromEntries(categories.map(row=>[row.name,row.id]));
  await tx.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of,bank_name) VALUES(?,?,?,?,?)',id,'Anna · Girokonto',238500,'2026-11-30','Synthetikbank');
  await tx.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of,bank_name) VALUES(?,?,?,?,?)',id,'Ben · Girokonto',164000,'2026-11-30','Synthetikbank');
  await tx.runAsync('INSERT INTO financial_accounts(household_id,name,balance_cents,as_of,bank_name) VALUES(?,?,?,?,?)',id,'Rücklagenkonto',582000,'2026-11-30','Synthetikbank');
  const months=[['2026-06',320000,142500],['2026-07',320000,156300],['2026-08',335000,149800],['2026-09',320000,171200],['2026-10',320000,163400],['2026-11',335000,152600]];
  for(const [month,income,expenses] of months){
   await tx.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description) VALUES(?,'income',?,?,?)",id,income,`${month}-01`,'Synthetik: Gehalt Anna und Ben');
   const rows=[['Lebensmittel',Math.round(expenses*.34),'Supermarkt Anna'],['Wohnen',Math.round(expenses*.42),'Miete'],['Mobilität',Math.round(expenses*.12),'Öffis und Rad'],['Haustiere',Math.round(expenses*.05),'Tierbedarf'],['Abonnements',expenses-Math.round(expenses*.34)-Math.round(expenses*.42)-Math.round(expenses*.12)-Math.round(expenses*.05),'Streaming und Telefon']];
   for(const [category,amount,description] of rows){const entry=await tx.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description) VALUES(?,'expense',?,?,?)",id,amount,`${month}-05`,description);if(categoryId[category])await tx.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',entry.lastInsertRowId,categoryId[category],amount)}
  }
  for(const [category,amount] of [['Lebensmittel',70000],['Wohnen',95000],['Mobilität',28000],['Haustiere',18000],['Abonnements',25000]])if(categoryId[category])await tx.runAsync('INSERT INTO budgets(household_id,category_id,period,amount_cents) VALUES(?,?,?,?)',id,categoryId[category],'month',amount);
  await tx.runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id,interval_months,annual_extra_cents,first_due_on) VALUES(?,?,?,?,?,?,?,?)',id,'Miete',95000,1,categoryId.Wohnen||null,1,0,'2026-11-01');
  await tx.runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id,interval_months,annual_extra_cents,first_due_on) VALUES(?,?,?,?,?,?,?,?)',id,'Haushaltsversicherung',24000,15,categoryId.Wohnen||null,3,1200,'2026-11-15');
  await tx.runAsync('INSERT INTO recurring_costs(household_id,name,amount_cents,day_of_month,category_id,interval_months,annual_extra_cents,first_due_on) VALUES(?,?,?,?,?,?,?,?)',id,'Jahresservice',36000,20,categoryId.Mobilität||null,12,0,'2026-11-20');
  await tx.runAsync('INSERT INTO loans(household_id,name,remaining_cents,monthly_payment_cents,day_of_month,as_of,first_due_on) VALUES(?,?,?,?,?,?,?)',id,'Synthetischer Wohnkredit',1860000,72000,3,'2026-11-30','2026-11-03');
  await tx.runAsync('INSERT INTO pets(household_id,name,monthly_cents,quarterly_cents,yearly_cents,annual_extra_cents,created_on) VALUES(?,?,?,?,?,?,?)',id,'Milo',8500,12000,18000,5000,'2026-06-01');
  const goal=await tx.runAsync('INSERT INTO savings_goals(household_id,name,target_cents,opening_cents,monthly_plan_cents,target_date,created_on) VALUES(?,?,?,?,?,?,?)',id,'Urlaub 2027',180000,40000,25000,'2027-06-01','2026-06-01');
  await tx.runAsync('INSERT INTO savings_deposits(goal_id,amount_cents,booked_on) VALUES(?,?,?)',goal.lastInsertRowId,25000,'2026-10-05');
  await tx.runAsync('INSERT INTO savings_deposits(goal_id,amount_cents,booked_on) VALUES(?,?,?)',goal.lastInsertRowId,25000,'2026-11-05');
  await tx.runAsync('INSERT INTO future_scenarios(household_id,name,monthly_income_cents,monthly_expense_cents,monthly_reserve_cents,months,annual_growth_bps,created_on) VALUES(?,?,?,?,?,?,?,?)',id,'2027 mit Haustier und Rücklage',335000,185000,25000,12,200,'2026-11-30');
 });
 await normalizeSyntheticFinanceScope(db,id);
 return id;
}

