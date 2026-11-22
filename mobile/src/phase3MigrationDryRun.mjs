// Phase 3 draft: deterministic, read-only migration dry-run. No storage or network writes.
// Only explicit IDs are accepted; a dry-run never authorizes an actual migration.
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const ownerOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const remoteOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const localOk=v=>Number.isSafeInteger(v)&&v>0;
function validateInventory(inventory){
 if(!plain(inventory)||!Array.isArray(inventory.households)||!Array.isArray(inventory.entries)||!Array.isArray(inventory.accounts)||!Array.isArray(inventory.budgets)||!Array.isArray(inventory.receipts))throw new Error('Unvollständige lokale Inventur');
 const locals=new Set();
 for(const h of inventory.households){
  if(!plain(h)||!localOk(h.id)||locals.has(h.id))throw new Error('Doppelter oder ungültiger lokaler Haushalt');
  locals.add(h.id);
 }
 const counts={households:locals.size,entries:0,accounts:0,budgets:0,receipts:0};
 for(const type of ['entries','accounts','budgets','receipts']){
  const ids=new Set();
  for(const item of inventory[type]){
   if(!plain(item)||!localOk(item.id)||!localOk(item.household_id)||!locals.has(item.household_id)||ids.has(item.id))throw new Error('Ungültige lokale '+type+'-Referenz');
   ids.add(item.id);
  }
  counts[type]=ids.size;
 }
 return {locals,counts};
}
export function planMigrationDryRun({ownerId,inventory,remoteHouseholds,existingMappings,pendingCount}){
 if(!ownerOk(ownerId)||!Number.isSafeInteger(pendingCount)||pendingCount<0)throw new Error('Ungültiger Migrationskontext');
 const {locals,counts}=validateInventory(inventory);
 if(!Array.isArray(remoteHouseholds)||!Array.isArray(existingMappings))throw new Error('Serverhaushalte oder Zuordnungen fehlen');
 const authorized=new Set();
 for(const h of remoteHouseholds){
  if(!plain(h)||!remoteOk(h.id)||authorized.has(h.id))throw new Error('Ungültiger oder doppelter Serverhaushalt');
  authorized.add(h.id);
 }
 const localMappings=new Map(),remoteMappings=new Map();
 for(const mapping of existingMappings){
  if(!plain(mapping)||mapping.owner_id!==ownerId||!localOk(mapping.local_household_id)||!remoteOk(mapping.remote_household_id)||!locals.has(mapping.local_household_id)||!authorized.has(mapping.remote_household_id))throw new Error('Fremde oder ungültige Haushaltszuordnung');
  if(localMappings.has(mapping.local_household_id)||remoteMappings.has(mapping.remote_household_id))throw new Error('Nicht eindeutige Haushaltszuordnung');
  localMappings.set(mapping.local_household_id,mapping.remote_household_id);
  remoteMappings.set(mapping.remote_household_id,mapping.local_household_id);
 }
 const unmapped=[...locals].filter(id=>!localMappings.has(id)).sort((a,b)=>a-b);
 const blockers=[];
 if(pendingCount!==0)blockers.push('pending_offline_changes');
 if(unmapped.length)blockers.push('unmapped_local_households');
 // Deliberately never emit a migration/write command, even if no blockers remain.
 return Object.freeze({
  mode:'migration-dry-run',can_apply:false,owner_id:ownerId,
  counts:Object.freeze({...counts}),mapped_households:localMappings.size,
  unmapped_local_household_ids:Object.freeze(unmapped),blockers:Object.freeze(blockers),
  requires_backup:true,requires_explicit_approval:true,
  // An executable migration additionally requires a verified backup, server-side
  // ACL checks, a rollback strategy and a transactionally checked destination.
 });
}
