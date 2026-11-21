// Pure policy for a durable cleanup journal. Never performs filesystem I/O.
const STATES=Object.freeze(['planned','quarantined','purged']);
export function cleanupJournalTransition(current,next,{originalExists,quarantineExists,hasActiveReference,retentionUnchanged}={}){
 if(!STATES.includes(current)||!STATES.includes(next)||typeof originalExists!=='boolean'||typeof quarantineExists!=='boolean'||typeof hasActiveReference!=='boolean'||typeof retentionUnchanged!=='boolean')
  return Object.freeze({allowed:false,reason:'invalid_evidence'});
 if(hasActiveReference)return Object.freeze({allowed:false,reason:'active_reference'});
 if(!retentionUnchanged)return Object.freeze({allowed:false,reason:'changed_retention'});
 if(originalExists===quarantineExists)return Object.freeze({allowed:false,reason:'ambiguous_files'});
 if(current==='planned'&&next==='quarantined'&&!originalExists&&quarantineExists)
  return Object.freeze({allowed:true,reason:'quarantined'});
 // Physical purge must not be authorized by a journal transition alone.
 return Object.freeze({allowed:false,reason:'transition_not_authorized'});
}
