// Pure UI projection for server entries with a locally queued deletion.
// The server row remains visible until an authenticated receipt confirms the
// mutation, so a failed or conflicted delete can never silently disappear.
export function pendingDeleteEntryIds(pending,kind,householdId=null){
 if(!Array.isArray(pending))return new Set();
 if(kind!=='personal_delete'&&kind!=='household_delete')return new Set();
 const ids=new Set();
 for(const item of pending){
  if(!item||item.kind!==kind||!item.payload||typeof item.payload.entry_id!=='string'||!item.payload.entry_id)continue;
  if(kind==='personal_delete'&&item.household_id!==null)continue;
  if(kind==='household_delete'&&(typeof householdId!=='string'||item.household_id!==householdId))continue;
  ids.add(item.payload.entry_id);
 }
 return ids;
}
