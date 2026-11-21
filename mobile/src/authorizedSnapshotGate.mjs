// Read-only validation of server-authorized snapshot, never an offline permission grant.
const id=v=>typeof v==='string'&&v.length>0&&v.length<=128;
export function validateAuthorizedSnapshot(snapshot){
 const deny=reason=>Object.freeze({ok:false,reason});
 if(!snapshot||snapshot.snapshot_version!==1||!Array.isArray(snapshot.households)||
    !Array.isArray(snapshot.personal_entries)||!Array.isArray(snapshot.shared_entries))return deny('invalid_snapshot');
 const allowed=new Set();
 for(const h of snapshot.households){
  if(!h||!id(h.id)||allowed.has(h.id))return deny('duplicate_or_invalid_household');
  allowed.add(h.id);
 }
 const groups=new Map();
 for(const group of snapshot.shared_entries){
  if(!group||!allowed.has(group.household_id)||groups.has(group.household_id)||!Array.isArray(group.entries))return deny('unauthorized_or_duplicate_group');
  groups.set(group.household_id,group.entries);
 }
 if(groups.size!==allowed.size)return deny('incomplete_snapshot');
 return Object.freeze({ok:true,allowedHouseholdIds:Object.freeze([...allowed]),byHousehold:Object.freeze(Object.fromEntries(groups))});
}
export function reconcileAuthorizedSelection(selectedId,validated){
 if(!validated?.ok)return Object.freeze({selectedId:null,entries:Object.freeze([]),revoked:true});
 if(selectedId===null||selectedId===undefined)return Object.freeze({selectedId:null,entries:Object.freeze([]),revoked:false});
 if(!validated.allowedHouseholdIds.includes(selectedId))return Object.freeze({selectedId:null,entries:Object.freeze([]),revoked:true});
 return Object.freeze({selectedId,entries:validated.byHousehold[selectedId],revoked:false});
}
