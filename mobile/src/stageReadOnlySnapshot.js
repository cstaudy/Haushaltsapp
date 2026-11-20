// Phase 2: isolated server snapshot cache. Never writes to the existing entries,
// allocations, budgets, accounts or documents tables. Not enabled in the UI.
// A caller must explicitly select both household IDs and confirm no pending outbox writes.
import {getDb} from './database';
import {buildReadOnlySyncPreview} from './readOnlySyncPreview.mjs';

export async function stageReadOnlySnapshot(snapshot,{localHouseholdId,remoteHouseholdId,ownerId,pendingCount}){
 if(typeof ownerId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(ownerId))throw new Error('Angemeldetes Konto fehlt');
 if(!Number.isSafeInteger(pendingCount)||pendingCount<0)throw new Error('Status der Offline-Warteschlange unbekannt');
 if(pendingCount!==0)throw new Error('Offline-Buchungen müssen vor der Vorschau geklärt werden');
 const preview=buildReadOnlySyncPreview(snapshot,localHouseholdId,remoteHouseholdId);
 const db=await getDb();
 // Keep all remote IDs as TEXT. Do not use local INTEGER IDs as remote entry IDs.
 await db.execAsync(`CREATE TABLE IF NOT EXISTS phase2_remote_preview (
  owner_id TEXT NOT NULL,
  local_household_id INTEGER NOT NULL,
  remote_household_id TEXT NOT NULL,
  snapshot_version INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner_id,local_household_id)
 );`);
 await db.withExclusiveTransactionAsync(async tx=>{
  const local=await tx.getFirstAsync('SELECT id FROM households WHERE id=?',localHouseholdId);
  if(!local)throw new Error('Lokaler Haushalt existiert nicht');
  const existing=await tx.getFirstAsync('SELECT remote_household_id FROM phase2_remote_preview WHERE owner_id=? AND local_household_id=?',ownerId,localHouseholdId);
  if(existing&&existing.remote_household_id!==remoteHouseholdId)throw new Error('Andere Serverzuordnung vorhanden; explizite Klärung erforderlich');
  await tx.runAsync(`INSERT INTO phase2_remote_preview(owner_id,local_household_id,remote_household_id,snapshot_version,payload)
   VALUES(?,?,?,?,?) ON CONFLICT(owner_id,local_household_id)
   DO UPDATE SET snapshot_version=excluded.snapshot_version,payload=excluded.payload`,
   ownerId,localHouseholdId,remoteHouseholdId,preview.snapshot_version,JSON.stringify(preview));
 });
 return {staged:true,mode:'read-only',local_household_id:localHouseholdId,remote_household_id:remoteHouseholdId,personal_count:preview.personal_entries.length,shared_count:preview.shared_entries.length};
}
export async function readStagedSnapshot(ownerId,localHouseholdId){
 if(typeof ownerId!=='string'||!Number.isSafeInteger(localHouseholdId)||localHouseholdId<=0)throw new Error('Ungültige Vorschau-Anfrage');
 const db=await getDb();
 const table=await db.getFirstAsync("SELECT name FROM sqlite_master WHERE type='table' AND name='phase2_remote_preview'");
 if(!table)return null;
 const row=await db.getFirstAsync('SELECT payload FROM phase2_remote_preview WHERE owner_id=? AND local_household_id=?',ownerId,localHouseholdId);
 return row?JSON.parse(row.payload):null;
}
