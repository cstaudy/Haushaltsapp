// Phase 3: read-only comparison of migration inventory with remote destination.
// This does not read file bytes, restore a backup or authorize writes.
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const TYPES=['entries','accounts','budgets','receipts'];
export function compareMigrationDestination(localInventory,remoteInventory,householdMappings){
 if(!plain(localInventory)||!plain(remoteInventory)||!Array.isArray(householdMappings))throw new Error('Inventuren und Zuordnungen erforderlich');
 const localToRemote=new Map(),remoteIds=new Set();
 for(const m of householdMappings){
  if(!plain(m)||!Number.isSafeInteger(m.local_household_id)||m.local_household_id<=0||!id(m.remote_household_id)||localToRemote.has(m.local_household_id)||remoteIds.has(m.remote_household_id))throw new Error('Nicht eindeutige Haushaltszuordnung');
  localToRemote.set(m.local_household_id,m.remote_household_id);remoteIds.add(m.remote_household_id);
 }
 const localCounts={},remoteCounts={},blockers=[];
 for(const type of TYPES){
  const local=localInventory[type],remote=remoteInventory[type];
  if(!Array.isArray(local)||!Array.isArray(remote))throw new Error('Unvollständige '+type+'-Inventur');
  const localKeys=new Set(),remoteKeys=new Set();
  for(const row of local){
   if(!plain(row)||!Number.isSafeInteger(row.id)||row.id<=0||!Number.isSafeInteger(row.household_id)||row.household_id<=0||!localToRemote.has(row.household_id))throw new Error('Nicht zugeordnete lokale '+type);
   const key=row.household_id+':'+row.id;
   if(localKeys.has(key))throw new Error('Doppelte lokale '+type);
   localKeys.add(key);
  }
  for(const row of remote){
   if(!plain(row)||!id(row.id)||!id(row.household_id)||!remoteIds.has(row.household_id)||!integer(row.version)||row.version<1)throw new Error('Ungültige entfernte '+type);
   const key=row.household_id+':'+row.id;
   if(remoteKeys.has(key))throw new Error('Doppelte entfernte '+type);
   remoteKeys.add(key);
  }
  localCounts[type]=local.length;remoteCounts[type]=remote.length;
  // An occupied destination cannot be assumed empty or merged by name/position.
  if(remote.length)blockers.push('destination_not_empty_'+type);
 }
 return Object.freeze({mode:'destination-comparison',can_apply:false,
  local_counts:Object.freeze(localCounts),remote_counts:Object.freeze(remoteCounts),
  blockers:Object.freeze(blockers),requires_verified_backup:true,requires_restore_test:true});
}
