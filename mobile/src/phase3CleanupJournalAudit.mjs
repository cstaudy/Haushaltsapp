import {hasValidCleanupFileMetadata} from './phase3CleanupFileMetadata.mjs';
import {decideCleanupRecovery} from './phase3CleanupRecovery.mjs';
import {sameRetentionSnapshot} from './phase3RetentionSnapshot.mjs';

// Read-only inspection of persisted cleanup intents. Never moves or deletes files.
// Legacy journal entries without a complete snapshot always require manual review.
// Database inventory alone is insufficient: require both filesystem listings.
// A missing quarantine directory listing must never be interpreted as empty.
export function auditCleanupInventory(inventory,{originalNames,quarantineNames}={}){
 if(!inventory||inventory.read_only!==true)throw Error('Ungültige Datenbankinventur');
 return auditCleanupJournal({...inventory,originalNames,quarantineNames});
}
export function auditCleanupJournal({householdId,journal,retention,documents,originalNames,quarantineNames}={}){
 if(!Number.isSafeInteger(householdId)||householdId<=0||!Array.isArray(journal)||!Array.isArray(retention)||
    !Array.isArray(documents)||!Array.isArray(originalNames)||!Array.isArray(quarantineNames))
  throw Error('Unvollständige Bereinigungsinventur');
 // A journal with a claimed "purged" state must not be accepted merely
 // because its file is absent: absence is not proof of an authorized purge.
 // Until durable, independently verified purge evidence exists, never
 // classify such rows as successfully completed.
 const result=[];
 const journalCounts=new Map();
 for(const item of journal){
  if(!item||typeof item.relative_path!=='string'||!Number.isSafeInteger(item.household_id)||item.household_id<=0)
   throw Error('Unvollständiges Bereinigungsjournal');
  journalCounts.set(item.relative_path,(journalCounts.get(item.relative_path)||0)+1);
 }
 // One malformed filesystem entry invalidates the entire inventory. Do not
 // classify earlier journal rows as safe before encountering a bad name.
 const invalidFileInventory=originalNames.some(name=>typeof name!=='string')||
  quarantineNames.some(name=>typeof name!=='string');
 const unknownReferences=documents.some(d=>!d||typeof d.relative_path!=='string'||
  !Number.isSafeInteger(d.household_id)||d.household_id<=0);
 const unknownRetention=retention.some(row=>!row||typeof row.relative_path!=='string'||!Number.isSafeInteger(row.household_id)||row.household_id<=0);
 for(const item of journal){
  if(item?.household_id!==householdId)continue;
  const path=item.relative_path;
  if(typeof path!=='string'||!/^([1-9]\d*)_\d+_[a-z0-9]{6,40}\.(?:pdf|jpg|png)$/.test(path)||!path.startsWith(householdId+'_')){
   result.push(Object.freeze({path:path??null,action:'manual_review',reason:'invalid_path'}));continue;
  }
  if(journalCounts.get(path)!==1){result.push(Object.freeze({path,action:'manual_review',reason:'duplicate_journal'}));continue;}
  if(unknownRetention){result.push(Object.freeze({path,action:'manual_review',reason:'incomplete_retention'}));continue;}
  if(unknownReferences){result.push(Object.freeze({path,action:'manual_review',reason:'incomplete_references'}));continue;}
  // A terminal purge claim is never a safe retention decision, even when
  // an active reference or surviving original would otherwise yield keep_original.
  if(item.state==='purged'){
   result.push(Object.freeze({path,action:'manual_review',reason:'purge_not_independently_verified'}));continue;
  }
  if(item.snapshot_complete!==1){
   result.push(Object.freeze({path,action:'manual_review',reason:'incomplete_snapshot'}));continue;
  }
  // Names and database snapshots do not prove the bytes are intact. Even for
  // read-only recovery classification, malformed hashes or MIME/extension
  // mismatches must never look like a routine, verified file.
  if(!hasValidCleanupFileMetadata(path,item.sha256,item.mime_type)){
   result.push(Object.freeze({path,action:'manual_review',reason:'invalid_file_metadata'}));continue;
  }
  const matching=retention.filter(row=>row?.relative_path===path);
  // A path must never be considered safe when another household also retains it.
  const retentionUnchanged=matching.length===1&&matching[0].household_id===householdId&&sameRetentionSnapshot(matching[0],item);
  // The inventory must consist only of names, never ambiguous metadata objects.
  if(invalidFileInventory){
   result.push(Object.freeze({path,action:'manual_review',reason:'incomplete_file_inventory'}));continue;
  }
  const originalCount=originalNames.filter(name=>name===path).length;
  const quarantineCount=quarantineNames.filter(name=>name===path).length;
  if(originalCount>1||quarantineCount>1){result.push(Object.freeze({path,action:'manual_review',reason:'ambiguous_inventory'}));continue;}
  const decision=decideCleanupRecovery({
   state:item.state,originalExists:originalCount===1,quarantineExists:quarantineCount===1,
   hasActiveReference:documents.some(row=>row.relative_path===path),retentionUnchanged
  });
  if(decision.action==='complete'){
   result.push(Object.freeze({path,action:'manual_review',reason:'purge_not_independently_verified'}));
   continue;
  }
  result.push(Object.freeze({path,...decision}));
 }
 return Object.freeze(result);
}
