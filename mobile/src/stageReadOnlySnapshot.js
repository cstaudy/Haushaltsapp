// Phase 2: metadata-only snapshot staging. No remote financial payloads are stored.
// Never writes to existing entries, allocations, budgets, accounts or documents.
// Not wired to the UI. Requires explicit household IDs and an empty offline outbox.
import {getDb} from './database';
import {buildReadOnlySyncPreview} from './readOnlySyncPreview.mjs';

export async function stageReadOnlySnapshot(snapshot,{localHouseholdId,remoteHouseholdId,ownerId,pendingCount}){
 if(typeof ownerId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(ownerId))throw new Error('Angemeldetes Konto fehlt');
 if(!Number.isSafeInteger(pendingCount)||pendingCount<0)throw new Error('Status der Offline-Warteschlange unbekannt');
 if(pendingCount!==0)throw new Error('Offline-Buchungen müssen vor der Vorschau geklärt werden');
 const preview=buildReadOnlySyncPreview(snapshot,localHouseholdId,remoteHouseholdId);
 const db=await getDb();
 // Only mapping and counts are retained, never sensitive remote entries or personal data.
 await db.execAsync(`CREATE TABLE IF NOT EXISTS phase2_remote_preview_meta (
  owner_id TEXT NOT NULL,
  local_household_id INTEGER NOT NULL,
  remote_household_id TEXT NOT NULL,
  snapshot_version INTEGER NOT NULL,
  personal_count INTEGER NOT NULL,
  shared_count INTEGER NOT NULL,
  PRIMARY KEY(owner_id,local_household_id)
 );`);
 await db.withExclusiveTransactionAsync(async tx=>{
  const local=await tx.getFirstAsync('SELECT id FROM households WHERE id=?',localHouseholdId);
  if(!local)throw new Error('Lokaler Haushalt existiert nicht');
  const existing=await tx.getFirstAsync('SELECT remote_household_id FROM phase2_remote_preview_meta WHERE owner_id=? AND local_household_id=?',ownerId,localHouseholdId);
  if(existing&&existing.remote_household_id!==remoteHouseholdId)throw new Error('Andere Serverzuordnung vorhanden; explizite Klärung erforderlich');
  const remoteAssigned=await tx.getFirstAsync('SELECT local_household_id FROM phase2_remote_preview_meta WHERE owner_id=? AND remote_household_id=?',ownerId,remoteHouseholdId);
  if(remoteAssigned&&remoteAssigned.local_household_id!==localHouseholdId)throw new Error('Server-Haushalt ist bereits einem anderen lokalen Haushalt zugeordnet');
  await tx.runAsync(`INSERT INTO phase2_remote_preview_meta(owner_id,local_household_id,remote_household_id,snapshot_version,personal_count,shared_count)
   VALUES(?,?,?,?,?,?) ON CONFLICT(owner_id,local_household_id)
   DO UPDATE SET snapshot_version=excluded.snapshot_version,personal_count=excluded.personal_count,shared_count=excluded.shared_count`,
   ownerId,localHouseholdId,remoteHouseholdId,preview.snapshot_version,preview.personal_entries.length,preview.shared_entries.length);
 });
 return {staged:true,mode:'read-only',local_household_id:localHouseholdId,remote_household_id:remoteHouseholdId,personal_count:preview.personal_entries.length,shared_count:preview.shared_entries.length};
}
