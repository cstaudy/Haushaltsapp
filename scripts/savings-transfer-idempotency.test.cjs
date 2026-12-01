'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../mobile/src/database.js'),'utf8');
const start=source.indexOf('export async function transferToSavingsGoal(');
const end=source.indexOf('// Nur vollständige Rücknahme',start);
assert.ok(start>=0&&end>start,'Savings transfer implementation not found');
const body=source.slice(start,end).replace('export async function','async function');
const operationKeys=new Map();
const deposits=[];
const account={id:1,balance_cents:70000};
let nextId=1,failInsert=false,transactionCalls=0;
function reset(){operationKeys.clear();deposits.length=0;account.balance_cents=70000;nextId=1;failInsert=false;transactionCalls=0;}
const tx={
 async getFirstAsync(sql,...params){
  if(sql.includes('financial_accounts'))return params[0]===1&&params[1]===9?{...account}:null;
  if(sql.includes('savings_goals'))return params[0]===12&&params[1]===9?{id:12}:null;
  throw Error('Unexpected query '+sql);
 },
 async runAsync(sql,...params){
  if(sql.startsWith('UPDATE financial_accounts')){
   const [amount,,id,hid,min]=params;
   if(id!==1||hid!==9||account.balance_cents<min)return {changes:0};
   account.balance_cents-=amount;return {changes:1};
  }
  if(sql.startsWith('INSERT INTO savings_deposits')){
   if(failInsert)throw Error('Simulated disk error');
   const id=nextId++;deposits.push({id,goal:params[0],amount:params[1]});return {lastInsertRowId:id};
  }
  if(sql.startsWith('INSERT INTO booking_operation_keys'))return {changes:1};
  throw Error('Unexpected mutation '+sql);
 }
};
const db={
 async withExclusiveTransactionAsync(fn){
  transactionCalls++;
  const snapshot={balance:account.balance_cents,items:deposits.map(x=>({...x})),keys:new Map(operationKeys),id:nextId};
  try{await fn(tx)}catch(error){account.balance_cents=snapshot.balance;deposits.splice(0,deposits.length,...snapshot.items);operationKeys.clear();for(const [k,v] of snapshot.keys)operationKeys.set(k,v);nextId=snapshot.id;throw error;}
 }
};
const validKey=key=>typeof key==='string'&&/^[a-zA-Z0-9_-]{12,100}$/.test(key);
const signature=values=>JSON.stringify(values);
const localTransaction=async(db,work)=>db.withExclusiveTransactionAsync(work);
const transfer=new Function('ensureSavingsTables','ensureIdempotencyTable','validOperationKey','validReportDate','bookingSignature','existingOperation','recordOperation','checkedBalanceChange','withLocalTransaction',body+'\nreturn transferToSavingsGoal;')(
 async()=>db,async()=>db,validKey,date=>/^\d{4}-\d{2}-\d{2}$/.test(date),signature,
 async(_,hid,type,key,sig)=>{const old=operationKeys.get(hid+':'+type+':'+key);if(old&&old.signature!==sig)throw Error('Vorgangsschlüssel wurde für andere Daten verwendet');return old?.id??null},
 async(_,hid,type,key,sig,id)=>{operationKeys.set(hid+':'+type+':'+key,{signature:sig,id})},
 (balance,amount,direction)=>direction==='out'?balance-amount:balance+amount,
 localTransaction
);
test('a repeated savings transfer debits only once and returns the same deposit id',async()=>{
 reset();const args=[9,1,12,1299,'2026-11-19','savings_transfer_001'];
 const first=await transfer(...args),again=await transfer(...args);
 assert.equal(first,again);assert.equal(account.balance_cents,68701);assert.equal(deposits.length,1);
 assert.equal(transactionCalls,2);
});
test('reusing a key for different cents is rejected without changes',async()=>{
 reset();await transfer(9,1,12,1299,'2026-11-19','savings_transfer_002');
 await assert.rejects(()=>transfer(9,1,12,70000,'2026-11-19','savings_transfer_002'),/andere Daten/);
 assert.equal(account.balance_cents,68701);assert.equal(deposits.length,1);
});
test('failed deposit insert rolls back account debit and key; retry succeeds',async()=>{
 reset();failInsert=true;
 await assert.rejects(()=>transfer(9,1,12,1299,'2026-11-19','savings_transfer_003'),/Simulated disk error/);
 assert.equal(account.balance_cents,70000);assert.equal(deposits.length,0);assert.equal(operationKeys.size,0);
 failInsert=false;await transfer(9,1,12,1299,'2026-11-19','savings_transfer_003');
 assert.equal(account.balance_cents,68701);assert.equal(deposits.length,1);
});
test('insufficient balance and invalid account never leave partial data',async()=>{
 reset();
 await assert.rejects(()=>transfer(9,1,12,70001,'2026-11-19','savings_transfer_004'),/Minus/);
 await assert.rejects(()=>transfer(9,2,12,1299,'2026-11-19','savings_transfer_005'),/nicht gefunden/);
 assert.equal(account.balance_cents,70000);assert.equal(deposits.length,0);
});
test('invalid operation key is rejected before touching the database',async()=>{
 reset();await assert.rejects(()=>transfer(9,1,12,1299,'2026-11-19','short'),/Vorgangsschlüssel/);
 assert.equal(transactionCalls,0);
});

test('Expo savings UI supplies stable keys and prevents double taps',()=>{
 const app=fs.readFileSync(path.join(__dirname,'../mobile/App.js'),'utf8');
 assert.match(app,/savingsSavingRef\.current=true/);
 assert.match(app,/if\(savingsSavingRef\.current\)return/);
  assert.match(app,/savingsTransferRef\.current\.key,financeScope,financeOwnerKey\)/);
 assert.match(app,/savingsTransferRef\.current=null/);
});

test('manual savings deposit uses an exclusive transaction and a stable retry key',async()=>{
 reset();
 const begin=source.indexOf('export async function addSavingsDeposit(');
 const end=source.indexOf('export async function listSavingsDeposits(',begin);
 assert.ok(begin>=0&&end>begin);
 const code=source.slice(begin,end).replace('export async function','async function');
 const manual=new Function('ensureSavingsTables','ensureIdempotencyTable','validOperationKey','validReportDate','bookingSignature','existingOperation','recordOperation','withLocalTransaction',code+'\\nreturn addSavingsDeposit;'.replace('\\n','\n'))(
  async()=>db,async()=>db,validKey,date=>/^\d{4}-\d{2}-\d{2}$/.test(date),signature,
  async(_,hid,type,key,sig)=>{const old=operationKeys.get(hid+':'+type+':'+key);if(old&&old.signature!==sig)throw Error('Vorgangsschlüssel wurde für andere Daten verwendet');return old?.id??null},
  async(_,hid,type,key,sig,id)=>{operationKeys.set(hid+':'+type+':'+key,{signature:sig,id})},
  localTransaction
 );
 const args=[9,12,2500,'2026-11-19','manual_savings_001'];
 const id=await manual(...args);
 assert.equal(await manual(...args),id);
 assert.equal(deposits.length,1);
 assert.equal(account.balance_cents,70000);
 await assert.rejects(()=>manual(9,12,2600,'2026-11-19','manual_savings_001'),/andere Daten/);
 failInsert=true;
 await assert.rejects(()=>manual(9,12,500,'2026-11-19','manual_savings_002'),/Simulated disk error/);
 assert.equal(deposits.length,1);
 assert.equal(operationKeys.has('9:savings_manual:manual_savings_002'),false);
});
test('Expo savings UI passes operation keys to manual and account transfers',()=>{
 const app=fs.readFileSync(path.join(__dirname,'../mobile/App.js'),'utf8');
  assert.match(app,/addSavingsDeposit\(household,savingsSelected,cents,today,savingsTransferRef\.current\.key,financeScope,financeOwnerKey\)/);
  assert.match(app,/transferToSavingsGoal\(household,sourceId,savingsSelected,cents,today,savingsTransferRef\.current\.key,financeScope,financeOwnerKey\)/);
});
