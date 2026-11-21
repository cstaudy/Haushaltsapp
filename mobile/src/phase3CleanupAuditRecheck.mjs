import {sameRetentionSnapshot} from './phase3RetentionSnapshot.mjs';
import {hasValidCleanupFileMetadata} from './phase3CleanupFileMetadata.mjs';

// Diagnostic-only consistency check after reading and hashing local file bytes.
// No lock is held; a positive result must never authorize a move or deletion.
export function isCleanupAuditStillCurrent({beforeEntry,afterInventory,beforeDecision,afterDecisions}={}){
 if(!beforeEntry||!afterInventory||afterInventory.read_only!==true||
    !beforeDecision||!Array.isArray(afterDecisions))return false;
 const rows=afterInventory.journal;
 if(!Array.isArray(rows)||!Number.isSafeInteger(beforeEntry.household_id)||
    beforeEntry.household_id<=0||afterInventory.householdId!==beforeEntry.household_id||
    typeof beforeEntry.relative_path!=='string'||
    !hasValidCleanupFileMetadata(beforeEntry.relative_path,beforeEntry.sha256,beforeEntry.mime_type)||
    !beforeEntry.relative_path.startsWith(String(beforeEntry.household_id)+'_')||
    beforeEntry.snapshot_complete!==1||
    !Number.isSafeInteger(beforeEntry.id)||beforeEntry.id<=0||
    typeof beforeEntry.created_at!=='string'||
    !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(beforeEntry.created_at)||
    beforeDecision.path!==beforeEntry.relative_path||
    typeof beforeDecision.reason!=='string'||beforeDecision.reason.length===0||
    beforeDecision.action!=='keep_original'&&beforeDecision.action!=='keep_quarantine')return false;
 const matches=rows.filter(row=>row?.relative_path===beforeEntry.relative_path);
 if(matches.length!==1)return false;
 const afterEntry=matches[0];
 if(afterEntry.id!==beforeEntry.id||
    afterEntry.household_id!==beforeEntry.household_id||
    !sameRetentionSnapshot(afterEntry,beforeEntry)||
    afterEntry.state!==beforeEntry.state||
    afterEntry.created_at!==beforeEntry.created_at||
    afterEntry.snapshot_complete!==beforeEntry.snapshot_complete)return false;
 const decisions=afterDecisions.filter(row=>row?.path===beforeEntry.relative_path);
 return decisions.length===1&&decisions[0].action===beforeDecision.action&&
  decisions[0].reason===beforeDecision.reason;
}
