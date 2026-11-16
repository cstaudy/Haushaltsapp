// Development-only durable outbox. SQLite is not encrypted: never use real financial data.
import * as SQLite from 'expo-sqlite';
let connection;
const activeSyncs=new Map();
async function db(){
 if(!connection){connection=SQLite.openDatabaseAsync('haushaltsapp_pending_dev.db').then(async d=>{
  await d.execAsync('CREATE TABLE IF NOT EXISTS pending(id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, household_id TEXT, payload TEXT NOT NULL, created_at TEXT NOT NULL)');
  return d;
 }).catch(e=>{connection=null;throw e})}
 return connection;
}
export async function enqueuePending(owner,kind,householdId,payload){
 const d=await db();
 await d.runAsync('INSERT OR IGNORE INTO pending(id,owner,kind,household_id,payload,created_at) VALUES(?,?,?,?,?,?)',payload.request_id,owner,kind,householdId||null,JSON.stringify(payload),new Date().toISOString());
}
export async function listPending(owner){const d=await db();const rows=await d.getAllAsync('SELECT * FROM pending WHERE owner=? ORDER BY created_at,id',owner);return rows.map(r=>({...r,payload:JSON.parse(r.payload)}))}
export async function removePending(owner,id){const d=await db();await d.runAsync('DELETE FROM pending WHERE owner=? AND id=?',owner,id)}
export async function syncPending(owner,api){
 // Share an in-flight promise for the same account to avoid concurrent replay.
 if(activeSyncs.has(owner))return activeSyncs.get(owner);
 const task=(async()=>{
  const pending=await listPending(owner);let sent=0;
  for(const item of pending){
   try{
    if(item.kind==='personal')await api.addPersonalEntry(item.payload);
    else if(item.kind==='household')await api.addHouseholdEntry(item.household_id,item.payload);
    else throw new Error('Unbekannter Warteschlangentyp');
   }catch(error){
    return {sent,remaining:pending.length-sent,error:{
     status:error.status||null,
     message:error.message||'Übertragung fehlgeschlagen'
    }};
   }
   await removePending(owner,item.id);sent++;
  }
  return {sent,remaining:0,error:null};
 })();
 activeSyncs.set(owner,task);
 try{return await task}finally{activeSyncs.delete(owner)}
}
