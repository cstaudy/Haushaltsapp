import {authorizeLocalFileCleanup} from './phase3CleanupAuthorization.mjs';

// Last read-only gate before a future quarantined cleanup.
// No file operations, SQLite mutations, timers, or background tasks here.
export function evaluateCleanupExecutionGate({
 householdId,path,selectedRetention,retention,documents,filenames,now,
 currentHouseholdId,writersIdle,backupOrRestoreIdle,inventoryComplete,
 quarantineReady,journalReady
}={}){
 const deny=reason=>Object.freeze({allowed:false,reason,read_only:true});
 if(!Number.isSafeInteger(householdId)||householdId<=0||
    currentHouseholdId!==householdId)return deny('household_changed');
 if(writersIdle!==true)return deny('writers_active_or_unknown');
 if(backupOrRestoreIdle!==true)return deny('backup_restore_active_or_unknown');
 if(inventoryComplete!==true)return deny('inventory_incomplete');
 if(quarantineReady!==true||journalReady!==true)return deny('recovery_not_ready');
 const decision=authorizeLocalFileCleanup({householdId,path,selectedRetention,retention,documents,filenames,now});
 if(decision.authorized!==true)return deny(decision.reason);
 return Object.freeze({allowed:true,reason:'eligible_for_quarantine_only',read_only:true});
}
