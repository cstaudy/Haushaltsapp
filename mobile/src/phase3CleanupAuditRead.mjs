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
 return {householdId,journal,retention,documents,read_only:true};
}
