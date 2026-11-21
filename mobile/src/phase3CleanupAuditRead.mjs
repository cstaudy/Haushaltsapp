import {CLEANUP_AUDIT_SELECT} from './phase3CleanupAuditQueries.mjs';

// Read-only SQL part of the Expo SQLite inventory transaction.
// Caller owns the transaction and must initialize the schema beforehand.
function checkedRows(rows,label){
 if(!Array.isArray(rows))throw Error('Unvollständige SQLite-Inventur: '+label);
 if(rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)||
   !Number.isSafeInteger(row.household_id)||row.household_id<=0||
   typeof row.relative_path!=='string'||row.relative_path.length===0))
  throw Error('Ungültige SQLite-Inventurzeile: '+label);
 return rows;
}
export async function readCleanupAuditRows(tx,householdId){
 if(!Number.isSafeInteger(householdId)||householdId<=0)throw Error('Ungültiger Haushalt');
 if(!tx||typeof tx.getAllAsync!=='function')throw Error('Ungültige SQLite-Transaktion');
 const journal=checkedRows(await tx.getAllAsync(CLEANUP_AUDIT_SELECT.journal),'Journal');
 const retention=checkedRows(await tx.getAllAsync(CLEANUP_AUDIT_SELECT.retention),'Aufbewahrung');
 const documents=checkedRows(await tx.getAllAsync(CLEANUP_AUDIT_SELECT.documents),'Dokumente');
 return {householdId,journal,retention,documents,read_only:true};
}
