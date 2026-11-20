// Phase 2: pure conflict planner. It NEVER sends writes or rebases a request.
// The backend is authoritative for versions. Redacted entries are not editable.
import {validateReadOnlySnapshot} from './readOnlySyncPreview.mjs';

const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const isId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,100}$/.test(v);
const kinds=new Set(['personal','personal_update','personal_delete','household','household_update','household_delete']);
const updating=new Set(['personal_update','personal_delete','household_update','household_delete']);
export function planPendingConflicts(snapshot,pending){
 validateReadOnlySnapshot(snapshot);
 if(!Array.isArray(pending))throw new Error('Ungültige Offline-Warteschlange');
 const households=new Map(snapshot.shared_entries.map(g=>[g.household_id,new Map(g.entries.map(e=>[e.id,e]))]));
 const personal=new Map(snapshot.personal_entries.map(e=>[e.id,e]));
 const seen=new Set(),decisions=[],earlierByEntry=new Set();
 for(const item of pending){
  if(!isObject(item)||!isId(item.id)||seen.has(item.id)||!kinds.has(item.kind)||!isObject(item.payload)||item.payload.request_id!==item.id)throw new Error('Ungültiger oder doppelter Offline-Auftrag');
  seen.add(item.id);
  const shared=item.kind.startsWith('household');
  const householdId=item.household_id;
  if(shared&&(typeof householdId!=='string'||!households.has(householdId))){
   decisions.push({request_id:item.id,status:'blocked',reason:'household_access_missing'});continue;
  }
  const entries=shared?households.get(householdId):personal;
  if(!updating.has(item.kind)){
   // New entries are never matched by amount/date/merchant. The server's
   // request receipt endpoint must be checked before any replay.
   decisions.push({request_id:item.id,status:'receipt_required',reason:'creation_not_inferred'});continue;
  }
  const target=item.payload.entry_id;
  // Record a recognizable target even when the first mutation has an invalid
  // version. Otherwise a later mutation could be incorrectly shown as eligible.
  const validTarget=typeof target==='string'&&target.length>0;
  const entryKey=validTarget?(shared?'household:'+householdId+':':'personal:')+target:null;
  if(entryKey&&earlierByEntry.has(entryKey)){
   decisions.push({request_id:item.id,status:'blocked',reason:'earlier_pending_change'});continue;
  }
  if(entryKey)earlierByEntry.add(entryKey);
  const expected=item.kind.endsWith('_delete')?item.payload.expected_version:item.payload.changes?.expected_version;
  if(!validTarget||!Number.isSafeInteger(expected)||expected<1){
   decisions.push({request_id:item.id,status:'blocked',reason:'invalid_target_or_version'});continue;
  }
  const remote=entries.get(target);
  if(!remote){
   decisions.push({request_id:item.id,status:'conflict',reason:'entry_missing_or_deleted'});continue;
  }
  if(shared&&!Object.hasOwn(remote,'visibility')){
   decisions.push({request_id:item.id,status:'blocked',reason:'redacted_entry'});continue;
  }
  if(remote.version!==expected){
   decisions.push({request_id:item.id,status:'conflict',reason:'version_mismatch',expected_version:expected,remote_version:remote.version});continue;
  }
  decisions.push({request_id:item.id,status:'eligible',reason:'version_matches',expected_version:expected});
 }
 return {mode:'review-only',decisions,ready:decisions.filter(x=>x.status==='eligible').length,conflicts:decisions.filter(x=>x.status==='conflict').length,blocked:decisions.filter(x=>x.status==='blocked').length};
}
