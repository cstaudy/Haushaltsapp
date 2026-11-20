// Crash recovery policy for a future two-phase, quarantined file cleanup.
// No filesystem or database side effects. Unknown states always require manual review.
export function decideCleanupRecovery({state,originalExists,quarantineExists,hasActiveReference,retentionUnchanged}={}){
 if(typeof originalExists!=='boolean'||typeof quarantineExists!=='boolean'||
    typeof hasActiveReference!=='boolean'||typeof retentionUnchanged!=='boolean')
  return Object.freeze({action:'manual_review',reason:'incomplete_evidence'});
 if(originalExists&&quarantineExists)
  return Object.freeze({action:'manual_review',reason:'duplicate_copies'});
 if(hasActiveReference){
  if(quarantineExists&&!originalExists)return Object.freeze({action:'manual_review',reason:'active_reference_needs_verified_restore'});
  if(originalExists&&!quarantineExists)return Object.freeze({action:'keep_original',reason:'active_reference'});
  return Object.freeze({action:'manual_review',reason:'missing_active_file'});
 }
 if(!retentionUnchanged)return Object.freeze({action:'manual_review',reason:'changed_retention'});
 if(state==='planned'){
  if(originalExists&&!quarantineExists)return Object.freeze({action:'keep_original',reason:'move_not_started'});
  if(!originalExists&&quarantineExists)return Object.freeze({action:'keep_quarantine',reason:'move_completed'});
 }
 if(state==='quarantined'&&!originalExists&&quarantineExists)
  return Object.freeze({action:'keep_quarantine',reason:'awaiting_finalization'});
 if(state==='purged'&&!originalExists&&!quarantineExists)
  return Object.freeze({action:'complete',reason:'already_purged'});
 return Object.freeze({action:'manual_review',reason:'unexpected_state'});
}
