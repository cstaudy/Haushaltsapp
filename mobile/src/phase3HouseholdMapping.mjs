// Phase 3 preparation: pure explicit household ID mapping contract.
// No database writes, financial data, network access or automatic name matching.
import {validateReadOnlySnapshot} from './readOnlySyncPreview.mjs';
const validOwner=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const validRemote=v=>typeof v==='string'&&v.length>0&&v.length<=128;
const validLocal=v=>Number.isSafeInteger(v)&&v>0;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function planExplicitHouseholdMappings(snapshot,ownerId,mappings,proposal){
 const data=validateReadOnlySnapshot(snapshot);
 if(!validOwner(ownerId)||!Array.isArray(mappings))throw new Error('Ungültiger Mapping-Kontext');
 const localIds=new Set(),remoteIds=new Set();
 for(const row of mappings){
  if(!plain(row)||row.owner_id!==ownerId||!validLocal(row.local_household_id)||!validRemote(row.remote_household_id))throw new Error('Ungültige oder fremde bestehende Zuordnung');
  if(localIds.has(row.local_household_id)||remoteIds.has(row.remote_household_id))throw new Error('Doppelte Haushaltszuordnung');
  localIds.add(row.local_household_id);remoteIds.add(row.remote_household_id);
 }
 if(!plain(proposal)||!validLocal(proposal.local_household_id)||!validRemote(proposal.remote_household_id))throw new Error('Explizite Haushaltskennungen erforderlich');
 const authorized=data.households.some(h=>h.id===proposal.remote_household_id);
 if(!authorized)throw new Error('Server-Haushalt für dieses Konto nicht freigegeben');
 const byLocal=mappings.find(m=>m.local_household_id===proposal.local_household_id);
 const byRemote=mappings.find(m=>m.remote_household_id===proposal.remote_household_id);
 if(byLocal&&byLocal.remote_household_id!==proposal.remote_household_id)throw new Error('Lokaler Haushalt bereits anders zugeordnet');
 if(byRemote&&byRemote.local_household_id!==proposal.local_household_id)throw new Error('Server-Haushalt bereits anderem lokalen Haushalt zugeordnet');
 return Object.freeze({
  mode:'mapping-preview',
  action:byLocal?'unchanged':'propose',
  owner_id:ownerId,
  local_household_id:proposal.local_household_id,
  remote_household_id:proposal.remote_household_id,
  // No entries, amounts, merchant details or migration commands.
 });
}
