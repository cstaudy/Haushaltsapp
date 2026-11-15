import * as SQLite from 'expo-sqlite';
let dbPromise;
export const getDb=()=>dbPromise||(dbPromise=SQLite.openDatabaseAsync('haushaltsplaner.db'));
const today=()=>new Date().toISOString().slice(0,10);
const iso=d=>d.toISOString().slice(0,10);
const startOf=(period)=>{const d=new Date();d.setHours(0,0,0,0);if(period==='month')d.setDate(1);else d.setDate(d.getDate()-({week:6,two_weeks:13,four_weeks:27}[period]||6));return iso(d)};
const endOf=()=>{const d=new Date();d.setDate(d.getDate()+1);return iso(d)};
export async function initDatabase(){const db=await getDb();await db.execAsync(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS households(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,parent_id INTEGER);
CREATE TABLE IF NOT EXISTS merchants(id INTEGER PRIMARY KEY,name TEXT NOT NULL,country TEXT NOT NULL,UNIQUE(name,country));
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,kind TEXT NOT NULL,merchant_id INTEGER,amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,description TEXT,FOREIGN KEY(household_id) REFERENCES households(id));
CREATE TABLE IF NOT EXISTS allocations(id INTEGER PRIMARY KEY,entry_id INTEGER NOT NULL,category_id INTEGER NOT NULL,amount_cents INTEGER NOT NULL,FOREIGN KEY(entry_id) REFERENCES entries(id));
CREATE TABLE IF NOT EXISTS budgets(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL,category_id INTEGER NOT NULL,period TEXT NOT NULL,amount_cents INTEGER NOT NULL,UNIQUE(household_id,category_id,period));
CREATE TABLE IF NOT EXISTS settings(household_id INTEGER PRIMARY KEY,detail TEXT NOT NULL DEFAULT 'standard');`);
if(!(await db.getFirstAsync('SELECT id FROM households LIMIT 1')))await db.runAsync('INSERT INTO households(name) VALUES(?)','Mein Haushalt');
for(const name of ['Lebensmittel','Drogerie & Pflege','Haushalt','Wohnen','Mobilität','Freizeit','Gesundheit','Tierhaltung','Sonstiges'])await db.runAsync('INSERT OR IGNORE INTO categories(name,parent_id) VALUES(?,NULL)',name);
}
export async function migrateV02(){return true}
export async function saveIncome({householdId,amountCents,date,description}){const db=await getDb();await db.runAsync("INSERT INTO entries(household_id,kind,amount_cents,booked_on,description) VALUES(?,'income',?,?,?)",householdId,amountCents,date,description||'')}
export async function saveExpense({householdId,merchantId,amountCents,date,description,allocations}){const db=await getDb();if(!allocations?.length||allocations.reduce((s,a)=>s+a.amountCents,0)!==amountCents)throw Error('Kategorien müssen dem Gesamtbetrag entsprechen');await db.withTransactionAsync(async()=>{const result=await db.runAsync("INSERT INTO entries(household_id,kind,merchant_id,amount_cents,booked_on,description) VALUES(?,'expense',?,?,?,?)",householdId,merchantId||null,amountCents,date,description||'');for(const a of allocations)await db.runAsync('INSERT INTO allocations(entry_id,category_id,amount_cents) VALUES(?,?,?)',result.lastInsertRowId,a.categoryId,a.amountCents)})}
export async function upsertBudget({householdId,categoryId,period,amountCents}){const db=await getDb();await db.runAsync('INSERT INTO budgets(household_id,category_id,period,amount_cents) VALUES(?,?,?,?) ON CONFLICT(household_id,category_id,period) DO UPDATE SET amount_cents=excluded.amount_cents',householdId,categoryId,period,amountCents)}
export async function getDetailLevel(householdId){const db=await getDb();return (await db.getFirstAsync('SELECT detail FROM settings WHERE household_id=?',householdId))?.detail||'standard'}
export async function setDetailLevel(householdId,detail){const db=await getDb();await db.runAsync('INSERT INTO settings(household_id,detail) VALUES(?,?) ON CONFLICT(household_id) DO UPDATE SET detail=excluded.detail',householdId,detail)}
export async function getPeriodReport(householdId,period){const db=await getDb(),start=startOf(period),end=endOf();
const totals=await db.getAllAsync('SELECT kind,SUM(amount_cents) cents FROM entries WHERE household_id=? AND booked_on>=? AND booked_on<? GROUP BY kind',householdId,start,end);
const categories=await db.getAllAsync("SELECT c.id,c.name,SUM(a.amount_cents) cents FROM entries e JOIN allocations a ON a.entry_id=e.id JOIN categories c ON c.id=a.category_id WHERE e.household_id=? AND e.booked_on>=? AND e.booked_on<? AND e.kind='expense' GROUP BY c.id,c.name ORDER BY cents DESC",householdId,start,end);
const merchants=await db.getAllAsync("SELECT COALESCE(m.name,'Ohne Geschäft') name,SUM(e.amount_cents) cents FROM entries e LEFT JOIN merchants m ON m.id=e.merchant_id WHERE e.household_id=? AND e.booked_on>=? AND e.booked_on<? AND e.kind='expense' GROUP BY m.id ORDER BY cents DESC",householdId,start,end);
const budgets=await db.getAllAsync("SELECT b.id,b.amount_cents,c.name category_name,COALESCE((SELECT SUM(a.amount_cents) FROM allocations a JOIN entries e ON e.id=a.entry_id WHERE e.household_id=b.household_id AND a.category_id=b.category_id AND e.booked_on>=? AND e.booked_on<?),0) spent_cents FROM budgets b JOIN categories c ON c.id=b.category_id WHERE b.household_id=? AND b.period=? ORDER BY c.name",start,end,householdId,period);
return {start,end,totals,categories,merchants,budgets}}
