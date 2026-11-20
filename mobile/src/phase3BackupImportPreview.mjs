// Phase 3: read-only backup import preflight. No file writes, restores or uploads.
const ID=/^[A-Za-z0-9_-]{1,128}$/;
const SHA=/^[a-f0-9]{64}$/;
const TYPES=['entries','accounts','budgets','receipts'];
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const positive=x=>Number.isSafeInteger(x)&&x>0;
export function previewLocalBackupImport({manifest,expectedOwnerId,authorizedHouseholdIds,existingRecordIds}={}){
 if(!plain(manifest)||manifest.schema_version!==1||!ID.test(expectedOwnerId??'')||
  !Array.isArray(authorizedHouseholdIds)||!plain(existingRecordIds))throw Error('Ungültiger Backup-Prüfkontext');
 const allowed=new Set();
 for(const id of authorizedHouseholdIds){if(!positive(id)||allowed.has(id))throw Error('Ungültige Haushaltsfreigabe');allowed.add(id)}
 if(manifest.owner_id!==expectedOwnerId||!Array.isArray(manifest.records)||
  Object.keys(manifest).some(k=>!['schema_version','owner_id','records'].includes(k)))throw Error('Backup nicht freigegeben');
 const existing=new Map();
 for(const type of TYPES){
  const ids=existingRecordIds[type];
  if(!Array.isArray(ids))throw Error('Unvollständiger Zielbestand');
  const set=new Set();
  for(const id of ids){if(!positive(id)||set.has(id))throw Error('Ungültiger Zielbestand');set.add(id)}
  existing.set(type,set);
 }
 const seen=new Set(),counts=Object.fromEntries(TYPES.map(t=>[t,0]));
 const blockers=[];
 for(const r of manifest.records){
  if(!plain(r)||Object.keys(r).some(k=>!['type','id','household_id','sha256'].includes(k))||
   !TYPES.includes(r.type)||!positive(r.id)||!positive(r.household_id)||!SHA.test(r.sha256??''))throw Error('Ungültiger Backup-Datensatz');
  if(!allowed.has(r.household_id))throw Error('Nicht freigegebener Backup-Haushalt');
  const key=r.type+':'+r.id;
  if(seen.has(key))throw Error('Doppelter Backup-Datensatz');
  seen.add(key);counts[r.type]++;
  if(existing.get(r.type).has(r.id))blockers.push('existing_'+r.type+'_id');
 }
 return Object.freeze({mode:'backup-import-preview',can_restore:false,requires_verified_file_bytes:true,
  requires_explicit_approval:true,counts:Object.freeze(counts),
  blockers:Object.freeze([...new Set(blockers)].sort())});
}
