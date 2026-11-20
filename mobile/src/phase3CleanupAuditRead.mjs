import {CLEANUP_AUDIT_SELECT} from './phase3CleanupAuditQueries.mjs';

// Read-only SQL part of the Expo SQLite inventory transaction.
// Caller owns the transaction and must initialize the schema beforehand.
export async function readCleanupAuditRows(tx,householdId){
 if(!Number.isSafeInteger(householdId)||householdId<=0)throw Error('Ungültiger Haushalt');
 if(!tx||typeof tx.getAllAsync!=='function')throw Error('Ungültige SQLite-Transaktion');
 const journal=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.journal);
 if(!Array.isArray(journal))throw Error('Unvollständige SQLite-Inventur: Journal');
 const retention=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.retention);
 if(!Array.isArray(retention))throw Error('Unvollständige SQLite-Inventur: Aufbewahrung');
 const documents=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.documents);
 if(!Array.isArray(documents))throw Error('Unvollständige SQLite-Inventur: Dokumente');
 // Never label a malformed row set as a complete, read-only audit inventory.
 for(const [label,rows] of [['Journal',journal],['Aufbewahrung',retention],['Dokumente',documents]]){
  if(rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)||
    !Number.isSafeInteger(row.household_id)||row.household_id<=0||
    typeof row.relative_path!=='string'||row.relative_path.length===0))
   throw Error('Ungültige SQLite-Inventurzeile: '+label);
 }
 return {householdId,journal,retention,documents,read_only:true};
}
