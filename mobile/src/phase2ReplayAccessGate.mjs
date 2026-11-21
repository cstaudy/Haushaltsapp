// Pure, fail-closed replay preflight. No queue mutations and no cached permissions.
// A server-authorized snapshot is mandatory before any queued write is transmitted.
export function authorizePendingReplay(snapshot,pending){
 const deny=(reason,householdId=null)=>Object.freeze({allowed:false,reason,householdId});
 if(!snapshot||snapshot.snapshot_version!==1||!Array.isArray(snapshot.households)||
    !Array.isArray(snapshot.shared_entries)||!Array.isArray(snapshot.personal_entries)||
    !Array.isArray(pending))return deny('invalid_snapshot');
 const ids=new Set();
 for(const h of snapshot.households){
  if(!h||typeof h.id!=='string'||!h.id||ids.has(h.id))return deny('invalid_memberships');
  ids.add(h.id);
 }
 const groups=new Set();
 for(const g of snapshot.shared_entries){
  if(!g||!ids.has(g.household_id)||groups.has(g.household_id)||!Array.isArray(g.entries))return deny('invalid_groups');
  groups.add(g.household_id);
 }
 if(groups.size!==ids.size)return deny('incomplete_snapshot');
 for(const item of pending){
  if(!item||typeof item.kind!=='string')return deny('invalid_pending');
  if(item.kind==='personal'||item.kind==='personal_update'||item.kind==='personal_delete')continue;
  if(!['household','household_update','household_delete'].includes(item.kind))return deny('invalid_pending');
  if(typeof item.household_id!=='string'||!ids.has(item.household_id))return deny('household_access_missing',item.household_id??null);
 }
 return Object.freeze({allowed:true,reason:'verified_snapshot',householdId:null});
}
