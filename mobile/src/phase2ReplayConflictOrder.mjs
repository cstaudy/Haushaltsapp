// A conflict blocks its own request and only LATER requests on the same entry.
// This is deliberately stateful in queue order; never pre-populate blockedEntries.
export function blockReplayAtConflict(item,entryKey,knownConflicts,blockedEntries){
 if(knownConflicts.has(item.id)){
  if(entryKey)blockedEntries.add(entryKey);
  return true;
 }
 return Boolean(entryKey&&blockedEntries.has(entryKey));
}
