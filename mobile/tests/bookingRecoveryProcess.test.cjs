// Process-boundary recovery test against the real database module.
// The child process writes only synthetic local data and terminates before the booking commit.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');

const root=path.join(__dirname,'..','..');
const databaseSource=fs.readFileSync(path.join(root,'mobile','src','database.js'),'utf8');
const money=fs.readFileSync(path.join(root,'mobile','src','moneyRules.js'),'utf8');
const modulePreferences=fs.readFileSync(path.join(root,'mobile','src','modulePreferences.mjs'),'utf8');
const merchantNameMatch=fs.readFileSync(path.join(root,'mobile','src','merchantNameMatch.mjs'),'utf8');
const moneyUrl='data:text/javascript;base64,'+Buffer.from(money).toString('base64');
const modulePreferencesUrl='data:text/javascript;base64,'+Buffer.from(modulePreferences).toString('base64');
const merchantNameMatchUrl='data:text/javascript;base64,'+Buffer.from(merchantNameMatch).toString('base64');

function loadDatabase(dbPath){
 const sqlite=new DatabaseSync(dbPath);
 const adapter={
  execAsync:async sql=>sqlite.exec(sql),
  runAsync:async(sql,...params)=>{const result=sqlite.prepare(sql).run(...params);return {changes:Number(result.changes),lastInsertRowId:Number(result.lastInsertRowid)}},
  getFirstAsync:async(sql,...params)=>sqlite.prepare(sql).get(...params)||null,
  getAllAsync:async(sql,...params)=>sqlite.prepare(sql).all(...params),
  withExclusiveTransactionAsync:async callback=>{sqlite.exec('BEGIN IMMEDIATE');try{const result=await callback(adapter);sqlite.exec('COMMIT');return result}catch(error){sqlite.exec('ROLLBACK');throw error}},
  withTransactionAsync:async callback=>{sqlite.exec('BEGIN');try{const result=await callback();sqlite.exec('COMMIT');return result}catch(error){sqlite.exec('ROLLBACK');throw error}}
 };
 let source=databaseSource
  .replace("import {checkedBalanceChange} from './moneyRules';",'import {checkedBalanceChange} from '+JSON.stringify(moneyUrl)+';')
  .replace("import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from './modulePreferences.mjs';",'import {mergeLegacyModuleRows,modulePreferenceScope,normalizeModuleUserKey} from '+JSON.stringify(modulePreferencesUrl)+';')
  .replace("import {resolveMerchantNameMatch} from './merchantNameMatch.mjs';",'import {resolveMerchantNameMatch} from '+JSON.stringify(merchantNameMatchUrl)+';')
  .replace("import * as SQLite from 'expo-sqlite';",'const SQLite=globalThis.__testSQLite;');
 globalThis.__testSQLite={openDatabaseAsync:async()=>adapter};
 return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')).then(module=>({module,adapter,sqlite}));
}

async function writeDraft(dbPath){
 const {module:db}=await loadDatabase(dbPath);
 await db.initDatabase();
 const householdId=(await db.getDb().then(database=>database.getFirstAsync('SELECT id FROM households LIMIT 1'))).id;
 await db.saveBookingOperationDraft({
  householdId,
  operationKey:'process_boundary_recovery_01',
  financeScope:'private',
  ownerUserKey:'local-device',
  payload:{entryType:'income',entryScope:'private',amountCents:12345,date:'2000-01-03',description:'Synthetische Prozessgrenzen-Wiederherstellung',merchantId:null,categoryId:null,accountId:null}
 });
 process.exit(17);
}

async function recoverDraft(dbPath){
 const {module:db}=await loadDatabase(dbPath);
 const drafts=await db.listBookingOperationDrafts(1,'private','local-device');
 assert.equal(drafts.length,1,'the unfinished draft must survive process termination');
 assert.equal(drafts[0].operation_key,'process_boundary_recovery_01');
 const entryId=await db.saveIncome({householdId:1,amountCents:12345,date:'2000-01-03',description:'Synthetische Prozessgrenzen-Wiederherstellung',operationKey:drafts[0].operation_key});
 const repeatedId=await db.saveIncome({householdId:1,amountCents:12345,date:'2000-01-03',description:'Synthetische Prozessgrenzen-Wiederherstellung',operationKey:drafts[0].operation_key});
 assert.equal(repeatedId,entryId,'recovery commit must remain idempotent');
 await db.clearBookingOperationDraft(drafts[0].operation_key);
 const database=await db.getDb();
 assert.equal((await database.getFirstAsync('SELECT COUNT(*) count FROM entries WHERE kind=? AND description=?','income','Synthetische Prozessgrenzen-Wiederherstellung')).count,1);
 assert.equal((await db.listBookingOperationDrafts(1,'private','local-device')).length,0,'committed recovery draft must be cleared');
}

if(['write','recover'].includes(process.argv[2])){
 const mode=process.argv[2];
 const dbPath=process.argv[3];
 if(!['write','recover'].includes(mode)||!dbPath)throw Error('invalid recovery worker arguments');
 (mode==='write'?writeDraft(dbPath):recoverDraft(dbPath)).catch(error=>{console.error(error.stack||error);process.exitCode=1});
}else{
 test('booking recovery survives a hard process boundary and remains idempotent',()=>{
  const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'haushaltsapp-recovery-'));
  const dbPath=path.join(tempDir,'synthetic-recovery.sqlite');
  try{
   const writer=spawnSync(process.execPath,[__filename,'write',dbPath],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
   assert.equal(writer.status,17,`writer must terminate before commit: ${writer.stderr}`);
   assert.equal(writer.signal,null,'writer should expose a deterministic process-boundary exit');
   const reader=spawnSync(process.execPath,[__filename,'recover',dbPath],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
   assert.equal(reader.status,0,`recovery process failed: ${reader.stderr||reader.stdout}`);
  }finally{
   fs.rmSync(tempDir,{recursive:true,force:true});
  }
 });
}
