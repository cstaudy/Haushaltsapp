import {CLEANUP_AUDIT_SELECT} from './phase3CleanupAuditQueries.mjs';

// Read-only SQL part of the Expo SQLite inventory transaction.
// Caller owns the transaction and must initialize the schema beforehand.
export async function readCleanupAuditRows(tx,householdId){
 if(!Number.isSafeInteger(householdId)||householdId<=0)throw Error('Ungültiger Haushalt');
 if(!tx||typeof tx.getAllAsync!=='function')throw Error('Ungültige SQLite-Transaktion');
 const journal=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.journal);
 const retention=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.retention);
 const documents=await tx.getAllAsync(CLEANUP_AUDIT_SELECT.documents);
 if(!Array.isArray(journal)||!Array.isArray(retention)||!Array.isArray(documents))
  throw Error('Unvollständige SQLite-Inventur');
 return {householdId,journal,retention,documents,read_only:true};
}
