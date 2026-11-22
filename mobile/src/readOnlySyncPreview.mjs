// Phase 2: pure, read-only boundary between the development API and a local preview.
// No database writes, no implicit merging of local integer IDs with remote text IDs.
// Keep this module dependency-free so it can be tested with Node and used by Expo.
const idOk=value=>typeof value==='string'&&value.length>0&&value.length<=128;
const centsOk=value=>Number.isSafeInteger(value)&&value!==0;
const dateOk=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T00:00:00Z'));
const allowedRole=new Set(['owner','admin','member']);
const allowedVisibility=new Set(['shared','private_shared_funds']);
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function entryOk(entry,personal){
 if(!plain(entry)||!idOk(entry.id)||!centsOk(entry.amount_cents)||!dateOk(entry.booked_on)||!Number.isSafeInteger(entry.version)||entry.version<1)return false;
 if(personal)return (entry.merchant===null||entry.merchant===undefined||typeof entry.merchant==='string')&&(entry.category===null||entry.category===undefined||typeof entry.category==='string')&&(entry.request_id===undefined||entry.request_id===null||idOk(entry.request_id));
 if(Object.hasOwn(entry,'visibility')&&!allowedVisibility.has(entry.visibility))return false;
 if(!Object.hasOwn(entry,'visibility')){
  // A redacted entry has exactly the fields the backend promises to a non-author.
  return Object.keys(entry).sort().join(',')==='amount_cents,booked_on,id,version';
 }
 return (entry.author_id===null||entry.author_id===undefined||idOk(entry.author_id))&&(entry.request_id===undefined||entry.request_id===null||idOk(entry.request_id));
}
export function validateReadOnlySnapshot(snapshot){
 if(!plain(snapshot)||snapshot.snapshot_version!==1||!Array.isArray(snapshot.households)||!Array.isArray(snapshot.personal_entries)||!Array.isArray(snapshot.shared_entries))throw new Error('Unbekanntes oder unvollständiges Synchronisierungsformat');
 const householdIds=new Set(),personalIds=new Set(),sharedIds=new Set();
 for(const h of snapshot.households){
  if(!plain(h)||!idOk(h.id)||typeof h.name!=='string'||!allowedRole.has(h.role)||householdIds.has(h.id))throw new Error('Ungültige Haushaltszuordnung');
  householdIds.add(h.id);
 }
 for(const e of snapshot.personal_entries){
  if(!entryOk(e,true)||personalIds.has(e.id))throw new Error('Ungültige persönliche Buchung');
  personalIds.add(e.id);
 }
 const groups=new Set();
 for(const group of snapshot.shared_entries){
  if(!plain(group)||!householdIds.has(group.household_id)||groups.has(group.household_id)||!Array.isArray(group.entries))throw new Error('Nicht autorisierte oder doppelte Haushaltsgruppe');
  groups.add(group.household_id);
  for(const e of group.entries){
   if(!entryOk(e,false)||sharedIds.has(e.id))throw new Error('Ungültige gemeinsame Buchung');
   sharedIds.add(e.id);
  }
 }
 if(groups.size!==householdIds.size)throw new Error('Haushaltsgruppen fehlen');
 return snapshot;
}
export function buildReadOnlySyncPreview(snapshot,localHouseholdId,remoteHouseholdId){
 const data=validateReadOnlySnapshot(snapshot);
 if(!Number.isSafeInteger(localHouseholdId)||localHouseholdId<=0)throw new Error('Lokale Haushaltskennung ungültig');
 if(!idOk(remoteHouseholdId))throw new Error('Server-Haushaltskennung ungültig');
 const household=data.households.find(h=>h.id===remoteHouseholdId);
 if(!household)throw new Error('Server-Haushalt ist nicht für dieses Konto freigegeben');
 const shared=data.shared_entries.find(g=>g.household_id===remoteHouseholdId);
 // This is a projection, never a merge instruction. Do not infer ownership from a name.
 return {mode:'read-only',snapshot_version:1,local_household_id:localHouseholdId,remote_household_id:remoteHouseholdId,role:household.role,personal_entries:data.personal_entries,shared_entries:shared.entries};
}
